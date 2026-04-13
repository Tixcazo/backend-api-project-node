// Product Route: จัดการเส้นทางที่เกี่ยวข้องกับสินค้า
// endpoint สำหรับสร้าง แก้ไข และลบสินค้าใช้ได้เฉพาะ Admin ส่วนการดูข้อมูลใช้ผู้ใช้ที่ล็อกอินได้
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const productService = require('../services/productService');

//WHAT: ดึงข้อมูลสินค้าทั้งหมด
//WHO: ผู้ใช้ที่ล็อกอินแล้ว
//HOW: ใช้ verifyToken ก่อนเรียก productService.getAllProducts()
//FLOW:
// 1) ตรวจสอบ token
// 2) ดึงสินค้าทั้งหมดจากฐานข้อมูล
// 3) คืน 200 พร้อม products data
//EDGE CASES:
// - 500: Internal Server Error
/**
 * @swagger
 * /products:
 *   get:
 *     summary: Get all products
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/', tokenControl.verifyToken, async (req, res) => {
	try{
		const products = await productService.getAllProducts();
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ products: products }
		});
	}catch(error){
		return res.status(500)
		.send({
			status: 'error',
			statusCode: 500,
			data:{ message: 'Internal Server Error' }
		});
	};
});

//WHAT: ดึงข้อมูลสินค้าตาม id
//WHO: ผู้ใช้ที่ล็อกอินแล้ว
//HOW: ใช้ verifyToken ก่อนเรียก productService.getProductById(req.params.id)
//FLOW:
// 1) ตรวจสอบ token
// 2) เรียก getProductById() ตาม id ที่รับมา
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม product data
//EDGE CASES:
// - 404: Product not found
// - 500: Internal Server Error
/**
 * @swagger
 * /products/{id}:
 *   get:
 *     summary: Get product by id
 *     tags:
 *       - Products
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
 *         description: Success
 *       404:
 *         description: Product not found
 */
router.get('/:id', tokenControl.verifyToken, async (req, res) => {
	try{
		const productId = await productService.getProductById(req.params.id);
		if(!productId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Product not found' }
			});
		};

		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ product: productId }
		});
	}catch(error){
		return res.status(500)
		.send({
			status: 'error',
			statusCode: 500,
			data:{ message: 'Internal Server Error' }
		});
	};
});

//WHAT: สร้างสินค้าใหม่
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบชื่อสินค้าซ้ำก่อนเรียก createProduct()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) อ่านชื่อสินค้าและข้อมูลอื่นจาก request body
// 3) ตรวจสอบชื่อซ้ำด้วย getProductByName()
// 4) ถ้าชื่อซ้ำคืน 400
// 5) ถ้าไม่ซ้ำสร้างสินค้าใหม่และคืน 201
//EDGE CASES:
// - 400: Product already exists
// - 500: Internal Server Error
/**
 * @swagger
 * /products/add:
 *   post:
 *     summary: Create product
 *     tags:
 *       - Products
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - quantity
 *               - price
 *               - brandId
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               price:
 *                 type: number
 *               brandId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Product created
 *       400:
 *         description: Product already exists
 */
router.post('/add', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const productName = req.body.Name || req.body.name;
		const existingProduct = await productService.getProductByName(productName);
		if(existingProduct){
			return res.status(400)
			.send({
				status: 'error',
				statusCode: 400,
				data:{ message: 'Product already exists' }
			});
		};

		const product = await productService.createProduct({
			Name: productName,
			Description: req.body.Description || req.body.description,
			Quantity: req.body.Quantity || req.body.quantity,
			Price: req.body.Price || req.body.price,
			BrandId: req.body.BrandId || req.body.brandId
		});
		return res.status(201)
		.send({
			status: 'success',
			statusCode: 201,
			data:{ product: product }
		});
	}catch(error){
		return res.status(500)
		.send({
			status: 'error',
			statusCode: 500,
			data:{ message: 'Internal Server Error' }
		});
	};
});

//WHAT: อัปเดตข้อมูลสินค้าตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก updateProduct()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getProductById() เพื่อตรวจสอบว่ามีสินค้าอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล สร้าง updateData จาก request body
// 5) เรียก updateProduct() และคืน 200 พร้อมข้อมูลที่อัปเดตแล้ว
//EDGE CASES:
// - 404: Product not found
// - 500: Internal Server Error
/**
 * @swagger
 * /products/update/{id}:
 *   put:
 *     summary: Update product
 *     tags:
 *       - Products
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
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               price:
 *                 type: number
 *               brandId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Product updated
 *       404:
 *         description: Product not found
 */
router.put('/update/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const productId = await productService.getProductById(req.params.id);
		if(!productId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Product not found' }
			});
		};

		const updateData = {};
		if(req.body.Name || req.body.name) updateData.Name = req.body.Name || req.body.name;
		if(req.body.Description || req.body.description) updateData.Description = req.body.Description || req.body.description;
		if(req.body.quantity !== undefined) updateData.quantity = req.body.quantity;
		if(req.body.Price || req.body.price) updateData.Price = req.body.Price || req.body.price;
		if(req.body.BrandId || req.body.brandId) updateData.BrandId = req.body.BrandId || req.body.brandId;

		const product = await productService.updateProduct(req.params.id, updateData);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ product: product }
		});
	}catch(error){
		return res.status(500)
		.send({
			status: 'error',
			statusCode: 500,
			data:{ message: 'Internal Server Error' }
		});
	};
});

//WHAT: ลบสินค้าตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก deleteProduct()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getProductById() เพื่อตรวจสอบว่ามีสินค้าอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล ลบสินค้าและคืน 200 พร้อมข้อความยืนยัน
//EDGE CASES:
// - 404: Product not found
// - 500: Internal Server Error
/**
 * @swagger
 * /products/delete/{id}:
 *   delete:
 *     summary: Delete product
 *     tags:
 *       - Products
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
 *         description: Product deleted
 *       404:
 *         description: Product not found
 */
router.delete('/delete/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const productId = await productService.getProductById(req.params.id);
		if(!productId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Product not found' }
			});
		};

		await productService.deleteProduct(req.params.id);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ message: 'Product deleted successfully' }
		});
	}catch(error){
		return res.status(500)
		.send({
			status: 'error',
			statusCode: 500,
			data:{ message: 'Internal Server Error' }
		});
	};
});

module.exports = router;
