
const log = require('../logger');
const config = require('../config');
const {client } = require('../database/NoSqlDB');
const {getEndpoint, postEndpoint} = require('../utils/ApiUtils');
const { getKey, setKey, redis } = require('../database/Redis');


//product related functions

//function for getting all product categories
async function getProductCategories() {
    let result = {success: false, message: "Error encountered while retrieving product categories."}
    let productCategoriesKey = `product_categories`;

    let productCategoriesData
    // Try to get cached value
    let cached = await getKey(productCategoriesKey);
    console.log("Cached data:", cached);
    if (cached) {
      // Parse JSON and return
      const productCategoriesData = cached;
      log.info("Product categories retrieved from cache.");
      return productCategoriesData
    }

    productCategoriesData =  await getEndpoint('dropsell_app.api.inventory.get_categories')
    await setKey(productCategoriesKey, JSON.stringify(productCategoriesData));

    return productCategoriesData
}


async function getProductsByCategoryStructured(categoryName) {
  const categoryKey = `products_by_category:${categoryName}`;
  // Try to get cached value
  let cached = await getKey(categoryKey);
  if (cached) {
    const products = cached;
    console.log("Products by category retrieved from cache.");
    return products;
  }

  // Cache miss: fetch from API
  console.log("Cache miss for category:", categoryName);
  const products = await getEndpoint(
    'dropsell_app.api.inventory.get_products_by_category',
    `category=${encodeURIComponent(categoryName)}`
  );

  // Store in Redis as JSON array
  await setKey(categoryKey, products);

  return products;
}

async function getRawUserCart(userID) {
  const cartKey = `cart:${userID}`;
  const cart = await redis.hgetall(cartKey);
  return cart;
}

async function getProductById(productID) {
    let result = {success: false, message: "Error encountered while retrieving product."}
    await client.connect();
    const db = client.db(config.mongoDBConfig.database);
    const productCollection = db.collection("product");
    try {
      
      const excludedFields =  {_id: 0, Cost: 0, DateCreated: 0, ImageURL: 0, userID: 0}
      const product = await productCollection.findOne({ProductId: productID}, { projection: excludedFields });
      if (product) {
        result.success = true
        result.message = "Product found"
        result.product = product
      }
    } catch (error) {
      log.error(`Error in getting product: ${error.message}`);
      result.success = false
      result.message = "Error encountered while retrieving product."
    } finally {
      return result
    }
}

async function addToCartProduct(productID, userID, quantity) {
  const result = {
    success: false,
    message: 'Error encountered while adding product to cart.'
  };

  try {
    const cartKey = `cart:${userID}`;

    // Increment quantity (creates field if not exists)
    await redis.hset(cartKey, productID, quantity);
    let productDetails = await addProductToDetailsCache(productID);
    result.success = true;
    result.message = 'Product added to cart';
  } catch (error) {
    console.error(error);
  }

  return result;
}

async function addProductToDetailsCache(productID) {
  const productKey = `product_details:${productID}`;
  // Try to get cached value
  let cached = await getKey(productKey);
  if (cached) {
    return cached;
  }
  productDetails = await getEndpoint('dropsell_app.api.inventory.get_product_by_id', `item_id=${encodeURIComponent(productID)}`);
  await setKey(productKey, JSON.stringify(productDetails));
  return productDetails;
}

async function removeProductToDetailsCache(productID) {
  const productKey = `product_details:${productID}`;
  await redis.del(productKey);
}

async function getCartProducts(userID) {
  const result = {
    success: false,
    message: 'Error encountered while retrieving cart products.',
    data: []
  };

  try {
    const cartKey = `cart:${userID}`;
    const cart = await redis.hgetall(cartKey);

    // Empty cart
    if (!cart || Object.keys(cart).length === 0) {
      result.success = true;
      result.data = [];
      return result;
    }

    const productIDs = Object.keys(cart);

    // Build product detail keys
    const productDetailKeys = productIDs.map(
      id => `product_details:${id}`
    );

    // MGET product details
    const cachedProducts = await redis.mget(productDetailKeys);
    const products = await Promise.all(cachedProducts.map(async (productJSON, index) => {
      if (!productJSON) {
        let productDetails = await addProductToDetailsCache(productIDs[index]);
        product = JSON.parse(productDetails);
        return {
          ...product, quantity: parseInt(cart[productIDs[index]])
        }
      }

      let product = JSON.parse(productJSON);
      if (Array.isArray(product)) product = product[0];

      return {
        ...product, quantity: parseInt(cart[productIDs[index]])
      };
    }));
    result.success = true;
    result.data = products;
  } catch (error) {
    console.error(error);
  }
  return result.data;
}

async function clearCartProducts(userID) {
  const result = {
    success: false,
    message: 'Error encountered while clearing cart products.'
  };
  try {
    const cartKey = `cart:${userID}`;
    await redis.del(cartKey);
    result.success = true;
    result.message = 'Cart cleared';
  } catch (error) {
    console.error(error);
  }
  return result;
}

async function removeCartProduct(productID, userID) {
  const result = {
    success: false,
    message: 'Error encountered while removing cart product.'
  };

  try {
    const cartKey = `cart:${userID}`;

    const deleted = await redis.hdel(cartKey, productID);

    if (deleted === 1) {
      result.success = true;
      result.message = 'Product removed from cart';
    } else {
      result.message = 'Product not found in cart';
    }
  } catch (error) {
    console.error(error);
  }

  return result;
}

async function searchProducts(searchString, userID) {
  
  let result = { success: false, message: "Error encountered while searching products." };
  
  try {
    console.log(`Searching products with search string: ${searchString} for user: ${userID}`);
    searchResult = await getEndpoint('dropsell_app.api.inventory.search_products', `search=${encodeURIComponent(searchString)}&&user=${encodeURIComponent(userID)}`);
    products = searchResult;
    // Check if any products were found
    if (products.length > 0) {
      result.success = true;
      result.message = "Products found";
      result.products = products;
    } else {
      result.success = false;
      result.message = "No products found";
    }
    
  } catch (error) {
    // Log the error and set the result accordingly
    log.error(`Error in searching products: ${error.message}`);
    result.success = false;
    result.message = "Error encountered while retrieving products.";
  } finally {
    // Ensure the client is closed after the operation
    await client.close();
    return result;
  }
}




module.exports =  { getProductCategories, getProductsByCategoryStructured,
                   getProductById, addToCartProduct, getCartProducts, 
                   removeCartProduct,clearCartProducts,getRawUserCart,
                    searchProducts
                  }
