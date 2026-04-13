// Order Route: จัดการเส้นทางที่เกี่ยวข้องกับคำสั่งซื้อ
// บาง endpoint ให้ Admin เท่านั้น และบาง endpoint ให้ผู้ใช้ดูคำสั่งซื้อของตัวเองได้
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const orderController = require('../services/orderService');

//WHAT: ดึงข้อมูลคำสั่งซื้อทั้งหมด
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก orderController.getAllOrders()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) ดึงรายการคำสั่งซื้อทั้งหมด
// 3) ถ้าไม่มีข้อมูลคืน 404
// 4) ถ้ามีข้อมูลคืน 200 พร้อม orders data
//EDGE CASES:
// - 404: No orders found
// - 500: Internal Server Error
/**
 * @swagger
 * /orders:
 *   get:
 *     summary: Get all orders
 *     description: Admin can view all orders in the system.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Orders retrieved successfully
 *       404:
 *         description: No orders found
 *       500:
 *         description: Internal server error
 */
router.get('/', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {

    try{

        const orders = await orderController.getAllOrders();

        if(orders.length === 0){
            return res.status(404).send({
                status: 'error',
                statusCode: 404,
                message: 'No orders found'
            });
        };

        return res.status(200).send({
            status: 'success',
            statusCode: 200,
            data: orders
        });

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };

});

//WHAT: ดึงข้อมูลคำสั่งซื้อรายรายการตาม id
//WHO: Admin ดูได้ทุก order, User ดูได้เฉพาะ order ของตัวเอง
//HOW: ใช้ verifyToken แล้วเลือก query ตาม role ของ req.user
//FLOW:
// 1) ตรวจสอบ token และอ่าน role จาก req.user
// 2) ถ้าเป็น Admin เรียก getOrderById(id)
// 3) ถ้าเป็น User เรียก getOrderById(id, req.user.id)
// 4) ถ้าไม่พบข้อมูลคืน 404
// 5) ถ้าพบข้อมูลคืน 200 พร้อม order data
//EDGE CASES:
// - 404: Order not found
// - 500: Internal Server Error
/**
 * @swagger
 * /orders/{id}:
 *   get:
 *     summary: Get order by id
 *     description: Admin can view any order, while normal users can view only their own orders.
 *     tags:
 *       - Orders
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
 *         description: Order retrieved successfully
 *       404:
 *         description: Order not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', tokenControl.verifyToken, async (req, res) => {

    try{

        //เราจะตรวจสอบสิทธิ์ของผู้ใช้ก่อนว่าเป็น 'Admin' หรือไม่ ถ้าไม่ใช่ Admin เราจะดึงข้อมูลคำสั่งซื้อโดยใช้ orderId และ userId ของผู้ใช้ที่ทำการร้องขอมา 
        //เพื่อให้แน่ใจว่าผู้ใช้ที่ไม่ใช่ Admin สามารถเข้าถึงคำสั่งซื้อของตนเองได้เท่านั้น
        let orderId;

        if(req.user.role == 'Admin'){ 

            //ถ้าเป็น Admin เราจะดึงข้อมูลคำสั่งซื้อโดยใช้ orderId เท่านั้น ซึ่งหมายความว่า Admin สามารถเข้าถึงคำสั่งซื้อทั้งหมดได้โดยไม่จำกัดเฉพาะคำสั่งซื้อของตนเอง
            orderId = await orderController.getOrderById(req.params.id);
                     
        }else{

            //ถ้าไม่ใช่ Admin เราจะดึงข้อมูลคำสั่งซื้อโดยใช้ orderId และ userId ของผู้ใช้ที่ทำการร้องขอมา เพื่อให้แน่ใจว่าผู้ใช้ที่ไม่ใช่ Admin สามารถเข้าถึงคำสั่งซื้อของตนเองได้เท่านั้น
            orderId = await orderController.getOrderById(req.params.id, req.user.id);

        }

        if(!orderId){
            return res.status(404).send({
                status: 'error',
                statusCode: 404,
                message: 'Order not found'
            })
        };

        return res.status(200).send({
            status: 'success',
            statusCode: 200,
            data: orderId
        })

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };
});

//WHAT: สร้างคำสั่งซื้อใหม่
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบข้อมูลที่จำเป็นก่อนเรียก createOrder()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) อ่าน userId, productId และ quantity จาก request body
// 3) ถ้าข้อมูลไม่ครบคืน 400
// 4) ถ้าครบ เรียก createOrder() และคืน 201 พร้อมข้อมูลคำสั่งซื้อ
//EDGE CASES:
// - 400: Missing required fields
// - 500: Internal Server Error
/**
 * @swagger
 * /orders/add:
 *   post:
 *     summary: Create order
 *     description: Admin creates a new order manually from request data.
 *     tags:
 *       - Orders
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - productId
 *               - quantity
 *             properties:
 *               userId:
 *                 type: integer
 *                 example: 1
 *               productId:
 *                 type: integer
 *                 example: 2
 *               quantity:
 *                 type: integer
 *                 example: 1
 *           example:
 *             userId: 1
 *             productId: 2
 *             quantity: 1
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Missing required fields
 *       500:
 *         description: Internal server error
 */
router.post('/add', tokenControl.verifyToken, authController.forAdminRole, async (req, res) =>  {

    try{
        
        const { userId, productId, quantity } = req.body;

        if(!userId || !productId || !quantity){
            return res.status(400).send({
                status: 'error',
                statusCode: 400,
                message: 'Missing required fields: Please check if userId, productId, and quantity are provided in the request body'
            });
        }

        const newOrder = await orderController.createOrder({ userId, productId, quantity });
        
        return res.status(201).send({
            status: 'success',
            statusCode: 201,
            data: { order: newOrder }
        });

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };
});

//WHAT: อัปเดตข้อมูลคำสั่งซื้อ
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก updateOrder(req.params.id, req.body)
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) ส่งข้อมูลจาก request body ไปให้ updateOrder()
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลและอัปเดตสำเร็จคืน 200 พร้อมข้อมูลล่าสุด
//EDGE CASES:
// - 404: Order not found
// - 500: Internal Server Error
/**
 * @swagger
 * /orders/{id}:
 *   put:
 *     summary: Update order
 *     description: Admin updates order fields using the request body.
 *     tags:
 *       - Orders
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
 *     responses:
 *       200:
 *         description: Order updated successfully
 *       404:
 *         description: Order not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {

    try{

        const orderUpdate = await orderController.updateOrder(req.params.id, req.body);
        
        if(!orderUpdate){
            return res.status(404).send({
                status: 'error',
                statusCode: 404,
                message: 'Order not found'
            });
        }

        return res.status(200).send({
            status: 'success',
            statusCode: 200,
            data: orderUpdate
        });

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };
});

//WHAT: อัปเดตสถานะของคำสั่งซื้อ
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบค่า Status ก่อนเรียก updateOrderStatus()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) อ่าน Status จาก request body และตรวจสอบว่าอยู่ในรายการที่อนุญาต
// 3) ถ้า Status ไม่ถูกต้องคืน 400
// 4) ถ้าถูกต้อง เรียก updateOrderStatus()
// 5) ถ้าไม่พบ order คืน 404
// 6) ถ้าสำเร็จคืน 200 พร้อมข้อมูลสถานะล่าสุด
//EDGE CASES:
// - 400: Invalid status value
// - 404: Order not found
// - 500: Internal Server Error
/**
 * @swagger
 * /orders/{id}/status:
 *   put:
 *     summary: Update order status
 *     description: Admin updates only the order status.
 *     tags:
 *       - Orders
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
 *               - Status
 *             properties:
 *               Status:
 *                 type: string
 *                 enum: [In Progress, Completed, Cancelled]
 *                 example: Completed
 *           example:
 *             Status: Completed
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Invalid status value
 *       404:
 *         description: Order not found
 *       500:
 *         description: Internal server error
 */
router.put('/:id/status', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {

    try{
        const { Status } = req.body;
        const validStatuses = ['In Progress', 'Completed', 'Cancelled'];

        if(!Status || !validStatuses.includes(Status)){
            return res.status(400).send({
                status: 'error',
                statusCode: 400,
                message: `Invalid status value: Status must be one of the following - ${validStatuses.join(', ')}`
            });
        };

        const orderStatusUpdate = await orderController.updateOrderStatus(req.params.id, Status);

        if(!orderStatusUpdate){
            return res.status(404).send({
                status: 'error',
                statusCode: 404,
                message: 'Order not found'
            });
        };

        return res.status(200).send({
            status: 'success',
            statusCode: 200,
            data: orderStatusUpdate
        });

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };
});

//WHAT: ลบคำสั่งซื้อตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก deleteOrder(req.params.id)
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก deleteOrder() ตาม id ที่รับมา
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าลบสำเร็จคืน 200 พร้อมข้อความยืนยัน
//EDGE CASES:
// - 404: Order not found
// - 500: Internal Server Error
/**
 * @swagger
 * /orders/{id}:
 *   delete:
 *     summary: Delete order
 *     description: Admin deletes an order by id.
 *     tags:
 *       - Orders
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
 *         description: Order deleted successfully
 *       404:
 *         description: Order not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {

    try{
        const orderDelete = await orderController.deleteOrder(req.params.id);

        if(!orderDelete){
            return res.status(404).send({
                status: 'error',
                statusCode: 404,
                message: 'Order not found'
            });
        }

        return res.status(200).send({
            status: 'success',
            statusCode: 200,
            message: `OrderID "${orderDelete.Id}" deleted successfully`
        });

    }catch(error){
        console.error(error);
        return res.status(500).send({
            status: 'error',
            statusCode: 500,
            message: 'Internal Server Error'
        });
    };
});

module.exports = router;
