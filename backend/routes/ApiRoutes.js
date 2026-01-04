const express = require('express');
const router = express.Router();
const encryptionUtils = require('../utils/EncryptionUtils')
const userUtils = require('../utils/UserUtils')
const inventoryService = require('../services/InventoryService')
const config = require('../config');
const {client } = require('../database/NoSqlDB');
const {getImageId} =  require('../services/ApiService')
const { GridFSBucket, ObjectId } = require('mongodb');
const userService = require('../services/UserService')
const orderService = require('../services/OrderService')
const { Readable } = require("stream");

module.exports = function(clientIO) {
    router.get('/check-authentication', async (req, res) => {
        let response = {success:false, message:"Not authenticated"}
        const token = req.header('Authorization');

        if (!token || !token.startsWith('Bearer ')) {
        return res.status(401).json(response);
        }

        const tokenValue = token.split(' ')[1];

        let verified = false;
        let tokenData
        try {
            tokenData = await encryptionUtils.verifyToken(tokenValue)
            if (tokenData) {
                verified = true;
            }
        } catch (err) {
            verified = false;
        }

        if (verified) {
            response.success = true
            response.message = "Authenticated"
            res.status(200).send(response);
        } else {
            res.status(401).send(response);
        }
    })

    router.get('/get-product-categories', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).json(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            console.log("Fetching product categories")
            const productCategories = await inventoryService.getProductCategories()


            res.status(200).json(productCategories)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-products-by-category/:categoryName', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).json(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const products = await inventoryService.getProductsByCategoryStructured(req.params.categoryName)

            res.status(200).json(products)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-product-by-id/:productId', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).json(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const product = await inventoryService.getProductById(req.params.productId)

            res.status(200).json(product)
        } catch (err) {
            console.log(err)
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    // router.get('/image/:fileId', async (req, res) => {
    //     const fileId = req.params.fileId;
    //     await client.connect();
    //     try {
    //         const db = client.db(config.mongoDBConfig.database);

    //         const bucket = new GridFSBucket(db, {
    //             bucketName: 'uploads',
    //         });

    //         const imageObjectIdResult = await getImageId(fileId)

    //         if (!imageObjectIdResult.success) {
    //             return res.status(400).json(imageObjectIdResult);
    //         }
    //         const imageObjectIdStr = imageObjectIdResult.imageId

    //         const imageObjectId = new ObjectId(imageObjectIdStr);

    //         // Find the image using the provided imageId
    //         const downloadStream = bucket.openDownloadStream(imageObjectId);

    //         // Set the appropriate response headers
    //         res.set('Content-Type', downloadStream.mimeType);

    //         // Pipe the image data to the response
    //         downloadStream.pipe(res);
    //     } catch (error) {
    //         console.error(error);
    //         return res.status(500).json({ success: false, message: 'Failed to retrieve image' });
    //     } finally {

    //     }

    // });

    router.post('/add-to-cart', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        console.log(isAuthenticated)
        if (!isAuthenticated.success) {
            res.status(401).json(isAuthenticated);
            return
        }
        console.log("check")
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            console.log("userData", userData)
            const result = await inventoryService.addToCartProduct(req.body.ProductId, userData.client_id, req.body.Quantity)
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-cart-products', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).json(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const result = await inventoryService.getCartProducts(userData.client_id)
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while getting cart products. Please contact support")
        }
    })

    // router.post('/append-cart-product', async (req, res) => {
    //     const isAuthenticated = await userUtils.isAuthenticated(req)
    //     if (!isAuthenticated.success) {
    //         res.status(401).json(isAuthenticated);
    //         return
    //     }

    //     try {
    //         const cartAppendData = req.body
    //         const tokenValue = await userUtils.getTokenFromRequest(req)
    //         const userData = await encryptionUtils.getTokenValue(tokenValue)
    //         const result = await inventoryService.appendCartProduct(cartAppendData.ProductId, userData.client_id, cartAppendData.Quantity, cartAppendData.IsIncrement)
    //         res.status(200).json(result)
    //     } catch (err) {
    //         res.status(401).send("Error encountered while login. Please contact support")
    //     }
    // })

    router.post('/remove-cart-product', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const cartRemoveData = req.body
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const result = await inventoryService.removeCartProduct(cartRemoveData.ProductId, userData.client_id)
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/search-products/:searchKey', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const searchKey = req.params.searchKey
            console.log(searchKey)
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const result = await inventoryService.searchProducts(searchKey)
            res.status(200).json(result)
        } catch (err) {
            console.log(err)
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-user-address', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const result = await userService.getUserAddress(userData.client_id)
            console.log
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-order-summary', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)

            const addressResult = await userService.getUserAddress(userData.client_id)
            const orderSummaryResult = await orderService.getOrderSummary(userData.client_id)
            orderSummaryResult.orderSummary.address = addressResult.address
            console.log(orderSummaryResult)
            res.status(200).json(orderSummaryResult)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.post('/place-order', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const userAddress = req.body.address
            const result = await orderService.placeOrder(userData.client_id, userAddress)

            res.status(200).json(result)
        } catch (err) {
            console.log(err)
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-client-order/:orderState', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const orderState = req.params.orderState
            console.log("orderState param", orderState)
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            const result = await orderService.getClientOrder(userData.client_id,orderState)
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })
    router.get('/get-client-order-cart/:orderId', async (req, res) => {
        const isAuthenticated = await userUtils.isAuthenticated(req)
        if (!isAuthenticated.success) {
            res.status(401).send(isAuthenticated);
            return
        }
        try {
            const orderId = req.params.orderId
            console.log("orderId param", orderId)
            const tokenValue = await userUtils.getTokenFromRequest(req)
            const userData = await encryptionUtils.getTokenValue(tokenValue)
            console.log("orderId", orderId)
            const result = await orderService.getClientOrderCartProducts(userData.client_id,orderId)
            res.status(200).json(result)
        } catch (err) {
            res.status(401).send("Error encountered while login. Please contact support")
        }
    })

    router.get('/get-image', async (req, res) => {
        const fileName = req.query.fileName;
        if (!fileName) {
            return res.status(400).json({ error: "Missing fileName parameter" });
        }

        try {
            const url = `${config.dropsellAppServer}/files/${fileName}`;

            const response = await fetch(url);

            if (!response.ok) {
                return res.status(response.status).send("Failed to fetch file");
            }

            // Copy headers (content-type, etc.)
            for (const [key, value] of response.headers.entries()) {
                res.setHeader(key, value);
            }

            // Convert WebStream → Node.js Stream
            const { Readable } = require("stream");
            const nodeStream = Readable.fromWeb(response.body);

            // Stream it to the client
            nodeStream.pipe(res);

        } catch (err) {
            console.error("Error proxying file:", err);
            res.status(500).send("Error fetching file");
        }
    });


return router
}
