/**
 * Neo4j functions for merging NPL products
 */

import { getSession } from './neo4j';
import { MedProd } from '@/types/npl-product';
import { logger } from './logger';
import { getBatchSize } from './batch-config';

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
    role: string;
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
                substanceId: substanceId,
                role: ingredient['ingredient-role-lx']?.['@_v'] || '',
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
      }));
    });

    if (pharmProductData.length > 0) {
      await session.run(
        `UNWIND $pharmProducts AS ppData
         MATCH (product:Product {nplid: ppData.nplid})
         MERGE (pp:PharmaceuticalProduct {id: ppData.id})
         SET pp.updatedAt = datetime()
         MERGE (product)-[:HAS_PHARMACEUTICAL_PRODUCT]->(pp)`,
        { pharmProducts: pharmProductData }
      );
    }

    // Create ingredient relationships to substances
    await session.run(
      `UNWIND $ingredients AS ingData
       MATCH (pp:PharmaceuticalProduct {id: ingData.pharmaceuticalProductId})
       MATCH (substance:Substance {seNSLid: ingData.substanceId})
       MERGE (pp)-[r:HAS_INGREDIENT]->(substance)
       SET r.ingredientId = ingData.ingredientId,
           r.role = ingData.role`,
      { ingredients: ingredientData }
    );
  }

  // Create packages
  const packageData: Array<{
    nplid: string;
    nplpackid: string;
    packText: string;
    otc: string | null;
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
      }
    }
  }

  if (packageData.length > 0) {
    await session.run(
      `UNWIND $packages AS pkgData
       MATCH (product:Product {nplid: pkgData.nplid})
       MERGE (pkg:Package {nplpackid: pkgData.nplpackid})
       SET pkg.packText = pkgData.packText,
           pkg.otc = pkgData.otc,
           pkg.updatedAt = datetime(),
           pkg.name = pkgData.nplpackid
       MERGE (product)-[:HAS_PACKAGE]->(pkg)`,
      { packages: packageData }
    );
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
    await session.run('MATCH (o:Organization) WHERE NOT (o)<-[:HAS_ORGANIZATION]-() DETACH DELETE o');
    
    logger.log('All products deleted successfully');
  } finally {
    await session.close();
  }
}
