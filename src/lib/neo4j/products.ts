/**
 * Neo4j functions for merging NPL products
 */

import { getSession } from '@/lib/neo4j/neo4j';
import { MedProd } from '@/types/xsd';
import { getBatchSize, logger } from '@/config';

/**
 * Merge NPL products into Neo4j
 * Note: Indexes should be created before calling this function using createProductIndexes()
 * 
 * @param products Array of products to merge
 */
export async function mergeProducts(products: MedProd[]): Promise<void> {
  const batchSize = getBatchSize();
  const session = await getSession();
  
  try {
    for (let i = 0; i < products.length; i += batchSize) {
      const batch = products.slice(i, i + batchSize);
      await mergeProductsBatch(session, batch);
      
      const processed = Math.min(i + batchSize, products.length);
      logger.log(`  Processed ${processed}/${products.length} products...`);
    }
  } finally {
    await session.close();
  }
}

/**
 * Merge a batch of products into Neo4j
 */
async function mergeProductsBatch(session: any, products: MedProd[]): Promise<void> {
  const batchSize = getBatchSize();
  const productData = products.map(product => ({
    nplid: product.nplid,
    medprodname: product.names?.medprodname?.['@_v'] || '',
    medprodnamelegal: product.names?.medprodnamelegal?.['@_v'] || '',
    strengthText: product['strength-text']?.v || null,
    atcCode: product.classifications?.['atc-code-lx']?.['@_v'] || null,
    productClass: product['productclass-lx']?.['@_v'] || null,
    prescription: product['prescription-lx']?.['@_v'] || null,
    approvalDate: product.approvaldate || null,
    withdrawalDate: product.withdrawaldate || null,
    salesStopped: product.flags?.salesstopped?.['@_v'] || null,
    biological: product.flags?.['biological-medprod-pharmaceutical-legislation']?.['@_v'] || null,
    antimicrobial: product.flags?.antimicrobial?.['@_v'] || null,
  }));

  // Create/update Product nodes
  await session.run(
    `UNWIND $products AS productData
     MERGE (product:Product {nplid: productData.nplid})
     SET product.medprodname = productData.medprodname,
         product.medprodnamelegal = productData.medprodnamelegal,
         product.strengthText = productData.strengthText,
         product.atcCode = productData.atcCode,
         product.productClass = productData.productClass,
         product.prescription = productData.prescription,
         product.approvalDate = productData.approvalDate,
         product.withdrawalDate = productData.withdrawalDate,
         product.salesStopped = productData.salesStopped,
         product.biological = productData.biological,
         product.antimicrobial = productData.antimicrobial,
         product.updatedAt = datetime(),
         product.name = productData.medprodname`,
    { products: productData }
  );

  // Create organizations and relationships
  const organizationData: Array<{
    nplid: string;
    organizationId: string;
    role: string;
  }> = [];

  for (const product of products) {
    if (product.organizations?.organization) {
      const orgs = Array.isArray(product.organizations.organization)
        ? product.organizations.organization
        : [product.organizations.organization];
      
      for (const org of orgs) {
        organizationData.push({
          nplid: product.nplid,
          organizationId: org['organization-lx']?.['@_v'] || '',
          role: org['organization-role-lx']?.['@_v'] || '',
        });
      }
    }
  }

  if (organizationData.length > 0) {
    await session.run(
      `UNWIND $organizations AS orgData
       MATCH (product:Product {nplid: orgData.nplid})
       MERGE (org:Organization {id: orgData.organizationId})
       SET org.updatedAt = datetime()
       MERGE (product)-[r:HAS_ORGANIZATION]->(org)
       SET r.role = orgData.role`,
      { organizations: organizationData }
    );
  }

  // Link products to SubstanceDescription when product has substance-description-lx
  const substanceDescriptionData: Array<{ nplid: string; mpaId: string }> = [];
  for (const product of products) {
    const mpaId = product["substance-description-lx"]?.["@_v"];
    if (mpaId) {
      substanceDescriptionData.push({ nplid: product.nplid, mpaId });
    }
  }
  if (substanceDescriptionData.length > 0) {
    await session.run(
      `UNWIND $items AS item
       MATCH (product:Product {nplid: item.nplid})
       MATCH (sd:SubstanceDescription {mpaId: item.mpaId})
       MERGE (product)-[:HAS_SUBSTANCE_DESCRIPTION]->(sd)`,
      { items: substanceDescriptionData }
    );
  }

  // Create pharmaceutical products, ingredients, and substance relationships
  const ingredientData: Array<{
    nplid: string;
    pharmaceuticalProductId: string;
    ingredientId: string;
    substanceId: string;
    ingredientRoleMpaId: string;
    quantity: string | null;
    quantityUnitMpaId: string | null;
    quantityUnitAltMpaId: string | null;
    relatedToId: string | null;
  }> = [];

  for (const product of products) {
    if (product['pharmaceutical-products']?.['pharmaceutical-product']) {
      const pharmProducts = Array.isArray(product['pharmaceutical-products']['pharmaceutical-product'])
        ? product['pharmaceutical-products']['pharmaceutical-product']
        : [product['pharmaceutical-products']['pharmaceutical-product']];
      
      for (const pharmProduct of pharmProducts) {
        if (pharmProduct.composition?.ingredient) {
          const ingredients = Array.isArray(pharmProduct.composition.ingredient)
            ? pharmProduct.composition.ingredient
            : [pharmProduct.composition.ingredient];
          
          for (const ingredient of ingredients) {
            const substanceId = ingredient['substance-lx']?.['@_v'];
            if (substanceId) {
              ingredientData.push({
                nplid: product.nplid,
                pharmaceuticalProductId: pharmProduct['@_id'],
                ingredientId: ingredient['@_id'],
                substanceId: String(substanceId),
                ingredientRoleMpaId: String(ingredient['ingredient-role-lx']?.['@_v'] || ''),
                quantity: ingredient.quantity?.['@_v'] ? String(ingredient.quantity['@_v']) : null,
                quantityUnitMpaId: ingredient['quantity-unit-lx']?.['@_v'] ? String(ingredient['quantity-unit-lx']['@_v']) : null,
                quantityUnitAltMpaId: ingredient['quantity-unit-alt-lx']?.['@_v'] ? String(ingredient['quantity-unit-alt-lx']['@_v']) : null,
                relatedToId: ingredient['@_related-to-id'] ? String(ingredient['@_related-to-id']) : null,
              });
            }
          }
        }
      }
    }
  }

  if (ingredientData.length > 0) {
    // Create pharmaceutical products
    const pharmProductData = products.flatMap(product => {
      if (!product['pharmaceutical-products']?.['pharmaceutical-product']) return [];
      const pharmProducts = Array.isArray(product['pharmaceutical-products']['pharmaceutical-product'])
        ? product['pharmaceutical-products']['pharmaceutical-product']
        : [product['pharmaceutical-products']['pharmaceutical-product']];
      
      return pharmProducts.map(pp => ({
        nplid: product.nplid,
        id: pp['@_id'],
        compRefQuantityMpaId: pp['comp-ref-quantity-lx']?.['@_v'] ? String(pp['comp-ref-quantity-lx']['@_v']) : null,
      }));
    });

    if (pharmProductData.length > 0) {
      // First create pharmaceutical products
      await session.run(
        `UNWIND $pharmProducts AS ppData
         MATCH (product:Product {nplid: ppData.nplid})
         MERGE (pp:PharmaceuticalProduct {id: ppData.id})
         SET pp.updatedAt = datetime()
         MERGE (product)-[:HAS_PHARMACEUTICAL_PRODUCT]->(pp)`,
        { pharmProducts: pharmProductData }
      );

      // Update with unit property from comp-ref-quantity-lx lexicon
      const pharmProductsWithUnit = pharmProductData.filter(pp => pp.compRefQuantityMpaId);
      if (pharmProductsWithUnit.length > 0) {
        for (let i = 0; i < pharmProductsWithUnit.length; i += batchSize) {
          const batch = pharmProductsWithUnit.slice(i, i + batchSize);
          
          await session.run(
            `UNWIND $pharmProducts AS ppData
             MATCH (pp:PharmaceuticalProduct {id: ppData.id})
             OPTIONAL MATCH (unitConcept:Concept {code: ppData.compRefQuantityMpaId, codeSystem: 'comp-ref-quantity-lx'})-[:HAS_DESIGNATION]->(unitDesignation:Designation)
             WHERE unitDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND unitDesignation.language = 'en'
             SET pp.unit = COALESCE(unitDesignation.value, ''),
                 pp.updatedAt = datetime()`,
            { pharmProducts: batch }
          );
        }
      }
    }

    // Create ingredient relationships to substances with dynamic relationship types
    if (ingredientData.length > 0) {
      for (let i = 0; i < ingredientData.length; i += batchSize) {
        const batch = ingredientData.slice(i, i + batchSize);
        
        await session.run(
          `UNWIND $ingredients AS ingData
           MATCH (pp:PharmaceuticalProduct {id: ingData.pharmaceuticalProductId})
           MATCH (substance:Substance {seNSLid: ingData.substanceId})
           OPTIONAL MATCH (roleConcept:Concept {code: ingData.ingredientRoleMpaId, codeSystem: 'ingredient-role-lx'})-[:HAS_DESIGNATION]->(roleDesignation:Designation)
           WHERE roleDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND roleDesignation.language = 'en'
           OPTIONAL MATCH (quantityUnitConcept:Concept {code: ingData.quantityUnitMpaId, codeSystem: 'quantity-unit-lx'})-[:HAS_DESIGNATION]->(quantityUnitDesignation:Designation)
           WHERE quantityUnitDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND quantityUnitDesignation.language = 'en'
           OPTIONAL MATCH (quantityUnitAltConcept:Concept {code: ingData.quantityUnitAltMpaId, codeSystem: 'quantity-unit-alt-lx'})-[:HAS_DESIGNATION]->(quantityUnitAltDesignation:Designation)
           WHERE quantityUnitAltDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND quantityUnitAltDesignation.language = 'en'
           WITH pp, substance, ingData, roleDesignation, quantityUnitDesignation, quantityUnitAltDesignation,
                'HAS_' + ingData.ingredientRoleMpaId + '_INGREDIENT' AS relType
           CALL apoc.merge.relationship(
             pp,
             relType,
             {},
             {
               ingredientId: ingData.ingredientId,
               quantity: ingData.quantity,
               role: COALESCE(roleDesignation.value, ''),
               quantityUnit: COALESCE(quantityUnitDesignation.value, ''),
               quantityUnitAlt: COALESCE(quantityUnitAltDesignation.value, '')
             },
             substance,
             {}
           ) YIELD rel
           RETURN count(rel) as created`,
          { ingredients: batch }
        );

        // Create relationships between substances if related-to-id exists
        const relatedIngredients = batch.filter(ing => ing.relatedToId);
        if (relatedIngredients.length > 0) {
          await session.run(
            `UNWIND $ingredients AS ingData
             MATCH (pp:PharmaceuticalProduct {id: ingData.pharmaceuticalProductId})-[r1]->(fromSubstance:Substance)
             WHERE r1.ingredientId = ingData.ingredientId
             MATCH (pp)-[r2]->(toSubstance:Substance)
             WHERE r2.ingredientId = ingData.relatedToId
             MERGE (fromSubstance)-[:RELATES_TO]->(toSubstance)`,
            { ingredients: relatedIngredients }
          );
        }
      }
    }
  }

  // Create packages
  const packageData: Array<{
    nplid: string;
    nplpackid: string;
    packText: string;
    otc: string | null;
  }> = [];

  // Create pack condition data
  const packConditionData: Array<{
    nplpackid: string;
    packConditionId: string;
    packConditionMpaId: string;
    pharmaceuticalProductId: string;
    shelfLifeValue: string;
    shelfLifeUnitMpaId: string;
    storageTempMpaId: string;
  }> = [];

  for (const product of products) {
    if (product.packages?.package) {
      const packages = Array.isArray(product.packages.package)
        ? product.packages.package
        : [product.packages.package];
      
      for (const pkg of packages) {
        packageData.push({
          nplid: product.nplid,
          nplpackid: pkg.nplpackid,
          packText: pkg['pack-text']?.v || '',
          otc: pkg.prescription?.otc?.['@_v'] || null,
        });

        // Extract all pack-condition-lx elements
        if (pkg.storage?.['pack-condition-lx']) {
          const packConditions = Array.isArray(pkg.storage['pack-condition-lx'])
            ? pkg.storage['pack-condition-lx']
            : [pkg.storage['pack-condition-lx']];
          
          for (const packCondition of packConditions) {
            if (packCondition['@_id'] && packCondition['@_v']) {
              const packConditionId = String(packCondition['@_id']);
              const packConditionMpaId = String(packCondition['@_v']);
              const pharmaceuticalProductId = String(packCondition['@_pharmaceutical-product-id'] || '');
              
              // Extract shelf-life value and shelf-life-unit-lx and storage-temp-lx
              let shelfLifeValue: string | null = null;
              let shelfLifeUnitMpaId: string | null = null;
              let storageTempMpaId: string | null = null;

              const shelfLife = (packCondition as any)['shelf-life'];
              if (shelfLife) {
                // shelf-life has cardinality 1, so it's a single object
                // Extract shelf-life value (@_v attribute)
                if ((shelfLife as any)['@_v'] !== undefined) {
                  shelfLifeValue = String((shelfLife as any)['@_v']);
                }
                // Extract shelf-life-unit-lx
                if ((shelfLife as any)['shelf-life-unit-lx']?.['@_v']) {
                  shelfLifeUnitMpaId = String((shelfLife as any)['shelf-life-unit-lx']['@_v']);
                }
                // Extract storage-temp-lx
                if ((shelfLife as any)['storage-temp-lx']?.['@_v']) {
                  storageTempMpaId = String((shelfLife as any)['storage-temp-lx']['@_v']);
                }
              }

              packConditionData.push({
                nplpackid: pkg.nplpackid,
                packConditionId,
                packConditionMpaId,
                pharmaceuticalProductId,
                shelfLifeValue: shelfLifeValue || '',
                shelfLifeUnitMpaId: shelfLifeUnitMpaId || '',
                storageTempMpaId: storageTempMpaId || '',
              });
            }
          }
        }
      }
    }
  }

  if (packageData.length > 0) {
    // First, create packages and relationships to products
    await session.run(
      `UNWIND $packages AS pkgData
       MATCH (product:Product {nplid: pkgData.nplid})
       MERGE (pkg:Package {nplpackid: pkgData.nplpackid})
       SET pkg.packText = pkgData.packText,
           pkg.otc = pkgData.otc,
           pkg.updatedAt = datetime(),
           pkg.name = pkgData.nplpackid
       MERGE (pkg)-[:INCLUDES]->(product)`,
      { packages: packageData }
    );

    // Create PackCondition nodes and relationships
    if (packConditionData.length > 0) {
      for (let i = 0; i < packConditionData.length; i += batchSize) {
        const batch = packConditionData.slice(i, i + batchSize);
        
        // Create PackCondition nodes with relationships to Package, PharmaceuticalProduct, and lexicon Concepts
        await session.run(
          `UNWIND $packConditions AS pcData
           MATCH (pkg:Package {nplpackid: pcData.nplpackid})
           OPTIONAL MATCH (pp:PharmaceuticalProduct {id: pcData.pharmaceuticalProductId})
           OPTIONAL MATCH (packConditionConcept:Concept {code: pcData.packConditionMpaId, codeSystem: 'pack-condition-lx'})-[:HAS_DESIGNATION]->(packConditionDesignation:Designation)
           WHERE packConditionDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND packConditionDesignation.language = 'en'
           OPTIONAL MATCH (shelfLifeUnitConcept:Concept {code: pcData.shelfLifeUnitMpaId, codeSystem: 'shelf-life-unit-lx'})-[:HAS_DESIGNATION]->(shelfLifeUnitDesignation:Designation)
           WHERE shelfLifeUnitDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND shelfLifeUnitDesignation.language = 'en'
           OPTIONAL MATCH (storageTempConcept:Concept {code: pcData.storageTempMpaId, codeSystem: 'storage-temp-lx'})-[:HAS_DESIGNATION]->(storageTempDesignation:Designation)
           WHERE storageTempDesignation.use = 'https://heybaberiba.com/designation-use#short-name' AND storageTempDesignation.language = 'en'
           MERGE (pc:PackCondition {id: pcData.packConditionId})
           SET pc.shelfLife = pcData.shelfLifeValue,
               pc.name = COALESCE(packConditionDesignation.value, ''),
               pc.shelfLifeUnit = COALESCE(shelfLifeUnitDesignation.value, ''),
               pc.storageTemp = COALESCE(storageTempDesignation.value, ''),
               pc.updatedAt = datetime()
           MERGE (pkg)-[:HAS_PACK_CONDITION]->(pc)
           FOREACH (pharmProd IN CASE WHEN pp IS NOT NULL THEN [pp] ELSE [] END |
             MERGE (pc)-[:FOR_PHARMACEUTICAL_PRODUCT]->(pharmProd)
           )
           FOREACH (concept IN CASE WHEN packConditionConcept IS NOT NULL THEN [packConditionConcept] ELSE [] END |
             MERGE (pc)-[:HAS_PACK_CONDITION_TYPE]->(concept)
           )
           FOREACH (concept IN CASE WHEN shelfLifeUnitConcept IS NOT NULL THEN [shelfLifeUnitConcept] ELSE [] END |
             MERGE (pc)-[:HAS_SHELF_LIFE_UNIT]->(concept)
           )
           FOREACH (concept IN CASE WHEN storageTempConcept IS NOT NULL THEN [storageTempConcept] ELSE [] END |
             MERGE (pc)-[:HAS_STORAGE_TEMP]->(concept)
           )`,
          { packConditions: batch }
        );
      }
    }
  }
}

/**
 * Delete all product-related nodes and relationships in batches
 */
export async function deleteAllProducts(): Promise<void> {
  const session = await getSession();
  const batchSize = getBatchSize();
  
  try {
    logger.log('Deleting all products in batches...');
    
    // Delete Products in batches (this will cascade delete related nodes via DETACH DELETE)
    let deletedCount = 0;
    let totalDeleted = 0;
    
    do {
      const result = await session.run(
        `MATCH (p:Product)
         WITH p LIMIT toInteger($batchSize)
         DETACH DELETE p
         RETURN count(p) as deleted`,
        { batchSize }
      );
      deletedCount = result.records[0]?.get('deleted')?.toNumber() || 0;
      totalDeleted += deletedCount;
      if (deletedCount > 0) {
        logger.log(`  Deleted ${totalDeleted} products...`);
      }
    } while (deletedCount > 0);
    
    // Delete any remaining Packages (orphaned)
    deletedCount = 0;
    do {
      const result = await session.run(
        `MATCH (p:Package)
         WITH p LIMIT toInteger($batchSize)
         DETACH DELETE p
         RETURN count(p) as deleted`,
        { batchSize }
      );
      deletedCount = result.records[0]?.get('deleted')?.toNumber() || 0;
    } while (deletedCount > 0);
    
    // Delete any remaining PharmaceuticalProducts (orphaned)
    deletedCount = 0;
    do {
      const result = await session.run(
        `MATCH (pp:PharmaceuticalProduct)
         WITH pp LIMIT toInteger($batchSize)
         DETACH DELETE pp
         RETURN count(pp) as deleted`,
        { batchSize }
      );
      deletedCount = result.records[0]?.get('deleted')?.toNumber() || 0;
    } while (deletedCount > 0);
    
    // Delete any remaining PackConditions (orphaned)
    deletedCount = 0;
    do {
      const result = await session.run(
        `MATCH (pc:PackCondition)
         WITH pc LIMIT toInteger($batchSize)
         DETACH DELETE pc
         RETURN count(pc) as deleted`,
        { batchSize }
      );
      deletedCount = result.records[0]?.get('deleted')?.toNumber() || 0;
    } while (deletedCount > 0);
    
    // Note: Organizations are managed separately through their own import/clear scripts
    // Products only reference them, so we don't delete them here
    
    logger.log(`All products deleted successfully (${totalDeleted} products total)`);
  } finally {
    await session.close();
  }
}
