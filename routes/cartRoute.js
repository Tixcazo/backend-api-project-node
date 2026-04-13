
// Cart Route: จัดการเส้นทางสำหรับการดำเนินการที่เกี่ยวข้องกับตะกร้าสินค้า เช่น การเพิ่มสินค้าในตะกร้า การดูรายการสินค้าที่อยู่ในตะกร้า การอัปเดตจำนวนสินค้าที่อยู่ในตะกร้า 
//และการลบรายการสินค้าจากตะกร้า โดยจะใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนของผู้ใช้ก่อนที่จะดำเนินการใดๆ กับตะกร้าสินค้า และจะใช้ cartController เพื่อเรียกใช้ฟังก์ชันที่เกี่ยวข้องกับการจัดการตะกร้าสินค้า
const express = require('express');
const router = express.Router();
const tokenControl = require('../middleware/jwtTokenControl');
const cartController = require('../services/cartService');

//WHAT: Route สำหรับดึงข้อมูลรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้
//WHO: Admin สามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจ role จาก req.user
// 2) ถ้าเป็น Admin เรียก getAllCarts(), ถ้าเป็น User เรียก getUserCart(req.user.id)
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม cart data 
//Edge Cases:
// - 404: No items in the cart
// - 500: An error occurred while retrieving cart items
/**
 * @swagger
 * /carts:
 *   get:
 *     summary: Get carts
 *     description: Admin can view all carts, while normal users can view only their own cart.
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Carts retrieved successfully
 *       404:
 *         description: No items in the cart
 *       500:
 *         description: Internal server error
 */
router.get('/', tokenControl.verifyToken, async (req, res) => {
    try {
        const cartItems = req.user.role === 'Admin'
            ? await cartController.getAllCarts()
            : await cartController.getUserCart(req.user.id);

        const isEmpty = Array.isArray(cartItems)
            ? cartItems.length === 0
            : cartItems.Items.length === 0;

        if (isEmpty) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'No items in the cart'
            });
        }

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: req.user.role === 'Admin' ? 'Carts retrieved successfully' : 'Cart items retrieved successfully',
            data: cartItems
        });

    } catch (error) {
        console.error('Error retrieving cart items:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: 'An error occurred while retrieving cart items'
        });
    }
});

//WHAT: Route สำหรับคำนวณราคารวมของสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบ
//WHO: ใช้สำหรับผู้ใช้ที่ล็อกอิน และคำนวณจากตะกร้าของ req.user.id
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจสอบโทเค็นของผู้ใช้
// 2) ดึงข้อมูลตะกร้าสินค้าของผู้ใช้จากฐานข้อมูล
// 3) ถ้าไม่มีรายการสินค้าคืน 404
// 4) ถ้ามีรายการสินค้าคำนวณราคารวมและคืน 200 พร้อมข้อมูล
//Edge Cases:
// - 404: No items in the cart to calculate total
// - 500: An error occurred while calculating cart total
/**
 * @swagger
 * /carts/total:
 *   get:
 *     summary: Calculate cart total
 *     description: Calculate the total price of the logged-in user's cart.
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart total calculated successfully
 *       404:
 *         description: No items in the cart to calculate total
 *       500:
 *         description: Internal server error
 */
router.get('/total', tokenControl.verifyToken, async (req, res) => {
    try {
        const userCart = await cartController.getUserCart(req.user.id);

        if (!userCart.Items.length) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'No items in the cart to calculate total'
            });
        }

        const totalPrice = await cartController.calculateCartTotal(req.user.id);

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart total calculated successfully',
            data: totalPrice
        });

    } catch (error) {
        console.error('Error calculating cart total:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: 'An error occurred while calculating cart total'
        });
    }
});

//WHAT: Route สำหรับเพิ่มสินค้าในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบ โดยผู้ใช้ทั่วไปสามารถเพิ่มสินค้าในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: ผู้ใช้ทั่วไปสามารถเพิ่มสินค้าในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจสอบโทเค็นของผู้ใช้
// 2) รับ productId และ quantity จาก body
// 3) ตรวจสอบความถูกต้องของข้อมูลที่รับมา
// 4) ดึงข้อมูลตะกร้าสินค้าของผู้ใช้จากฐานข้อมูล
// 5) เพิ่มสินค้าลงในตะกร้าสินค้าโดยใช้ cartController.addProductsToCart
// 6) คืน response พร้อมข้อมูลของรายการสินค้าที่เพิ่มลงในตะกร้า
//Edge Cases:
// - 400: Valid product ID and quantity are required
// - 500: An error occurred while adding product to cart
/**
 * @swagger
 * /carts/add:
 *   post:
 *     summary: Add product to cart
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *               - quantity
 *             properties:
 *               productId:
 *                 type: integer
 *                 example: 1
 *               quantity:
 *                 type: integer
 *                 example: 2
 *           example:
 *             productId: 1
 *             quantity: 2
 *     responses:
 *       200:
 *         description: Product added to cart successfully
 *       400:
 *         description: Invalid product id or quantity
 *       500:
 *         description: Internal server error
 */
router.post('/add', tokenControl.verifyToken, async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        if (!productId || quantity == null || Number(quantity) <= 0) {
            return res.status(400).send({
                success: false,
                statusCode: 400,
                message: 'Valid product ID and quantity are required'
            });
        }

        const userCart = await cartController.getUserCart(req.user.id);
        const addCartItem = await cartController.addProductsToCart(userCart.Id, productId, Number(quantity));

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Product added to cart successfully',
            data: addCartItem
        });

    } catch (error) {
        console.error('Error adding product to cart:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: error.message || 'An error occurred while adding product to cart'
        });
    }
});

//WHAT: Route สำหรับดำเนินการชำระเงินสำหรับสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบ โดยผู้ใช้ทั่วไปสามารถดำเนินการชำระเงินสำหรับสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: ผู้ใช้ทั่วไปสามารถดำเนินการชำระเงินสำหรับสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจสอบโทเค็นของผู้ใช้
// 2) ดึงข้อมูลตะกร้าสินค้าของผู้ใช้จากฐานข้อมูล
// 3) ตรวจสอบว่ามีรายการสินค้าที่อยู่ในตะกร้าสินค้าหรือไม่
// 4) ตรวจสอบความถูกต้องของรายการสินค้าที่อยู่ในตะกร้าสินค้า
// 5) ดำเนินการชำระเงินสำหรับสินค้าที่อยู่ในตะกร้าสินค้า
// 6) คืน response พร้อมข้อมูลผลลัพธ์การชำระเงิน
//Edge Cases:
// - 404: No items in the cart to checkout
// - 400: Some items in the cart are out of stock
// - 500: An error occurred while checking out cart
/**
 * @swagger
 * /carts/checkout:
 *   post:
 *     summary: Checkout cart
 *     description: Validate cart items and create an order from the logged-in user's cart.
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart checked out successfully
 *       400:
 *         description: Some items are invalid or out of stock
 *       404:
 *         description: No items in the cart to checkout
 *       500:
 *         description: Internal server error
 */
router.post('/checkout', tokenControl.verifyToken, async (req, res) => {
    try {
        const getCart = await cartController.getUserCart(req.user.id);

        if (!getCart.Items.length) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'No items in the cart to checkout'
            });
        }

        const cartValidation = await cartController.validateCartItems(getCart.Id);

        if (!cartValidation.isValid) {
            return res.status(400).send({
                success: false,
                statusCode: 400,
                message: 'Some items in the cart are out of stock',
                data: cartValidation.invalidItems
            });
        }

        const checkOutResult = await cartController.checkOutCart(req.user.id);

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart checked out successfully',
            data: checkOutResult
        });

    } catch (error) {
        console.error('Error checking out cart:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: error.message || 'An error occurred while checking out cart'
        });
    }
});

//WHAT: Route สำหรับดึงข้อมูลรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบตาม ID ของรายการสินค้า โดย Admin สามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: Admin สามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถดูรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจ role จาก req.user
// 2) ถ้าเป็น Admin เรียก getCartById(req.params.id), ถ้าเป็น User เรียก getCartById(req.params.id, req.user.id)
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม cart item data
//Edge Cases:
// - 404: Cart item not found
// - 500: An error occurred while retrieving cart item
/**
 * @swagger
 * /carts/{id}:
 *   get:
 *     summary: Get cart item by id
 *     description: Admin can view any cart item, while normal users can view only their own cart item.
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Cart item retrieved successfully
 *       404:
 *         description: Cart item not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id(\\d+)', tokenControl.verifyToken, async (req, res) => {
    try {
        const cartItem = req.user.role === 'Admin'
            ? await cartController.getCartById(req.params.id)
            : await cartController.getCartById(req.params.id, req.user.id);

        if (!cartItem) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'Cart item not found'
            });
        }

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart item retrieved successfully',
            data: cartItem
        });

    } catch (error) {
        console.error('Error retrieving cart item:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: 'An error occurred while retrieving cart item'
        });
    }
});

//WHAT: Route สำหรับอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบตาม ID ของรายการสินค้า โดย Admin สามารถอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: Admin สามารถอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจ role จาก req.user
// 2) ถ้าเป็น Admin เรียก getCartById(req.params.id), ถ้าเป็น User เรียก getCartById(req.params.id, req.user.id)
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล เรียก updateCartItem(id, Number(quantity)) เพื่ออัปเดตจำนวนสินค้า และคืน 200 พร้อมข้อมูลที่อัปเดตแล้ว
//Edge Cases:
// - 400: Valid quantity is required
// - 404: Cart item not found
// - 500: An error occurred while updating cart item
/**
 * @swagger
 * /carts/update/{id}:
 *   put:
 *     summary: Update cart item quantity
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - quantity
 *             properties:
 *               quantity:
 *                 type: integer
 *                 example: 3
 *           example:
 *             quantity: 3
 *     responses:
 *       200:
 *         description: Cart item updated successfully
 *       400:
 *         description: Invalid quantity
 *       404:
 *         description: Cart item not found
 *       500:
 *         description: Internal server error
 */
router.put('/update/:id(\\d+)', tokenControl.verifyToken, async (req, res) => {
    try {
        const { quantity } = req.body;
        const { id } = req.params;

        if (quantity == null || Number(quantity) <= 0) {
            return res.status(400).send({
                success: false,
                statusCode: 400,
                message: 'Valid quantity is required'
            });
        }

        const cartItem = req.user.role === 'Admin'
            ? await cartController.getCartById(id)
            : await cartController.getCartById(id, req.user.id);

        if (!cartItem) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'Cart item not found'
            });
        }

        const updateCartItem = await cartController.updateCartItem(id, Number(quantity));

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart item updated successfully',
            data: updateCartItem
        });

    } catch (error) {
        console.error('Error updating cart item:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: error.message || 'An error occurred while updating cart item'
        });
    }
});

//WHAT: Route สำหรับลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบตาม ID ของรายการสินค้า โดย Admin สามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: Admin สามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจ role จาก req.user
// 2) ถ้าเป็น Admin เรียก getCartById(req.params.id), ถ้าเป็น User เรียก getCartById(req.params.id, req.user.id)
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลทำการลบรายการสินค้าจากตะกร้าโดยใช้ cartController.removeCartItem และคืน 200 พร้อมข้อความยืนยันการลบ
//Edge Cases:
// - 404: Cart item not found
// - 500: An error occurred while deleting cart item
/**
 * @swagger
 * /carts/delete/{id}:
 *   delete:
 *     summary: Delete cart item
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Cart item deleted successfully
 *       404:
 *         description: Cart item not found
 *       500:
 *         description: Internal server error
 */
router.delete('/delete/:id(\\d+)', tokenControl.verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const cartItem = req.user.role === 'Admin'
            ? await cartController.getCartById(id)
            : await cartController.getCartById(id, req.user.id);

        if (!cartItem) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'Cart item not found'
            });
        }

        await cartController.removeCartItem(id);

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart item deleted successfully'
        });

    } catch (error) {
        console.error('Error deleting cart item:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: error.message || 'An error occurred while deleting cart item'
        });
    }
});

//WHAT: Route สำหรับลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่เข้าสู่ระบบทั้งหมด โดย Admin สามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//WHO: Admin สามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ทั้งหมดได้ ในขณะที่ User ทั่วไปสามารถลบรายการสินค้าที่อยู่ในตะกร้าสินค้าของตัวเองได้เท่านั้น
//HOW: ใช้ tokenControl.verifyToken เพื่อยืนยันตัวตนก่อนเข้าถึง route
//FLOW:
// 1) ตรวจ role จาก req.user
// 2) ถ้าเป็น Admin เรียก getUserCart(req.user.id), ถ้าเป็น User เรียก getUserCart(req.user.id)
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลทำการลบรายการสินค้าจากตะกร้าโดยใช้ cartController.clearCart และคืน 200 พร้อมข้อความยืนยันการลบ
//Edge Cases:
// - 404: No items in the cart to clear
// - 500: An error occurred while clearing cart
/**
 * @swagger
 * /carts/clear:
 *   delete:
 *     summary: Clear cart
 *     description: Remove all items from the logged-in user's cart.
 *     tags:
 *       - Carts
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Cart cleared successfully
 *       404:
 *         description: No items in the cart to clear
 *       500:
 *         description: Internal server error
 */
router.delete('/clear', tokenControl.verifyToken, async (req, res) => {
    try {
        const cartToClear = await cartController.getUserCart(req.user.id);

        if (!cartToClear.Items.length) {
            return res.status(404).send({
                success: false,
                statusCode: 404,
                message: 'No items in the cart to clear'
            });
        }

        await cartController.clearCart(cartToClear.Id);

        return res.status(200).send({
            success: true,
            statusCode: 200,
            message: 'Cart cleared successfully'
        });

    } catch (error) {
        console.error('Error clearing cart:', error);
        return res.status(500).send({
            success: false,
            statusCode: 500,
            message: error.message || 'An error occurred while clearing cart'
        });
    }
});

module.exports = router;
