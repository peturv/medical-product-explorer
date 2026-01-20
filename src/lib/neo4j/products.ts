/**
 * Neo4j functions for merging NPL products
 */

import { getSession } from './index';
import { MedProd } from '@/types/xsd';
import { logger } from '@/config/logger';
import { getBatchSize } from '@/config/batch-config';

/**
 * Create indexes for product-related nodes
 */
export async function createProductIndexes(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Creating indexes for products...');
    
    await session.run('CREATE INDEX product_nplid IF NOT EXISTS FOR (p:Product) ON (p.nplid)');
    await session.run('CREATE INDEX package_nplpackid IF NOT EXISTS FOR (p:Package) ON (p.nplpackid)');
    await session.run('CREATE INDEX pharmaceutical_product_id IF NOT EXISTS FOR (pp:PharmaceuticalProduct) ON (pp.id)');
    await session.run('CREATE INDEX pack_condition_id IF NOT EXISTS FOR (pc:PackCondition) ON (pc.id)');
    
    logger.log('Product indexes created successfully');
  } finally {
    await session.close();
  }
}

/**
 * Merge NPL products into Neo4j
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
             OPTIONAL MATCH (unitTerm:Term {id: ppData.compRefQuantityMpaId, lexiconName: 'comp-ref-quantity-lx'})
             SET pp.unit = COALESCE(unitTerm.en_short, ''),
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
           OPTIONAL MATCH (roleTerm:Term {id: ingData.ingredientRoleMpaId, lexiconName: 'ingredient-role-lx'})
           OPTIONAL MATCH (quantityUnitTerm:Term {id: ingData.quantityUnitMpaId, lexiconName: 'quantity-unit-lx'})
           OPTIONAL MATCH (quantityUnitAltTerm:Term {id: ingData.quantityUnitAltMpaId, lexiconName: 'quantity-unit-alt-lx'})
           WITH pp, substance, ingData, roleTerm, quantityUnitTerm, quantityUnitAltTerm,
                'HAS_' + ingData.ingredientRoleMpaId + '_INGREDIENT' AS relType
           CALL apoc.merge.relationship(
             pp,
             relType,
             {},
             {
               ingredientId: ingData.ingredientId,
               quantity: ingData.quantity,
               role: COALESCE(roleTerm.en_short, ''),
               quantityUnit: COALESCE(quantityUnitTerm.en_short, ''),
               quantityUnitAlt: COALESCE(quantityUnitAltTerm.en_short, '')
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
        
        // Create PackCondition nodes with relationships to Package, PharmaceuticalProduct, and lexicon Terms
        await session.run(
          `UNWIND $packConditions AS pcData
           MATCH (pkg:Package {nplpackid: pcData.nplpackid})
           OPTIONAL MATCH (pp:PharmaceuticalProduct {id: pcData.pharmaceuticalProductId})
           OPTIONAL MATCH (packConditionTerm:Term {id: pcData.packConditionMpaId, lexiconName: 'pack-condition-lx'})
           OPTIONAL MATCH (shelfLifeUnitTerm:Term {id: pcData.shelfLifeUnitMpaId, lexiconName: 'shelf-life-unit-lx'})
           OPTIONAL MATCH (storageTempTerm:Term {id: pcData.storageTempMpaId, lexiconName: 'storage-temp-lx'})
           MERGE (pc:PackCondition {id: pcData.packConditionId})
           SET pc.shelfLife = pcData.shelfLifeValue,
               pc.name = COALESCE(packConditionTerm.en_short, ''),
               pc.shelfLifeUnit = COALESCE(shelfLifeUnitTerm.en_short, ''),
               pc.storageTemp = COALESCE(storageTempTerm.en_short, ''),
               pc.updatedAt = datetime()
           MERGE (pkg)-[:HAS_PACK_CONDITION]->(pc)
           FOREACH (pharmProd IN CASE WHEN pp IS NOT NULL THEN [pp] ELSE [] END |
             MERGE (pc)-[:FOR_PHARMACEUTICAL_PRODUCT]->(pharmProd)
           )
           FOREACH (term IN CASE WHEN packConditionTerm IS NOT NULL THEN [packConditionTerm] ELSE [] END |
             MERGE (pc)-[:HAS_PACK_CONDITION_TYPE]->(term)
           )
           FOREACH (term IN CASE WHEN shelfLifeUnitTerm IS NOT NULL THEN [shelfLifeUnitTerm] ELSE [] END |
             MERGE (pc)-[:HAS_SHELF_LIFE_UNIT]->(term)
           )
           FOREACH (term IN CASE WHEN storageTempTerm IS NOT NULL THEN [storageTempTerm] ELSE [] END |
             MERGE (pc)-[:HAS_STORAGE_TEMP]->(term)
           )`,
          { packConditions: batch }
        );
      }
    }
  }
}

/**
 * Delete all product-related nodes and relationships
 */
export async function deleteAllProducts(): Promise<void> {
  const session = await getSession();
  try {
    logger.log('Deleting all products...');
    
    await session.run('MATCH (p:Product) DETACH DELETE p');
    await session.run('MATCH (p:Package) DETACH DELETE p');
    await session.run('MATCH (pp:PharmaceuticalProduct) DETACH DELETE pp');
    await session.run('MATCH (pc:PackCondition) DETACH DELETE pc');
    await session.run('MATCH (o:Organization) WHERE NOT (o)<-[:HAS_ORGANIZATION]-() DETACH DELETE o');
    
    logger.log('All products deleted successfully');
  } finally {
    await session.close();
  }
}
