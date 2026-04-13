// Brand Route: จัดการเส้นทางที่เกี่ยวข้องกับแบรนด์สินค้า
// ทุก endpoint ในไฟล์นี้ต้องยืนยันตัวตนและตรวจสอบสิทธิ์ Admin ก่อนเข้าถึง
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const brandService = require('../services/brandService');

//WHAT: ดึงข้อมูลแบรนด์ทั้งหมดในระบบ
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก brandService.getAllBrands()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getAllBrands() เพื่อดึงข้อมูลแบรนด์ทั้งหมด
// 3) คืน 200 พร้อมรายการแบรนด์
//EDGE CASES:
// - 500: Internal Server Error
/**
 * @swagger
 * /brands:
 *   get:
 *     summary: Get all brands
 *     tags:
 *       - Brands
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *       500:
 *         description: Internal server error
 */
router.get('/', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const brands = await brandService.getAllBrands();
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ brands: brands }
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

//WHAT: ดึงข้อมูลแบรนด์ตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก brandService.getBrandById(req.params.id)
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getBrandById() ตาม id ที่รับมา
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม brand data
//EDGE CASES:
// - 404: Brand not found
// - 500: Internal Server Error
/**
 * @swagger
 * /brands/{id}:
 *   get:
 *     summary: Get brand by id
 *     tags:
 *       - Brands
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
 *         description: Brand not found
 */
router.get('/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const brandId = await brandService.getBrandById(req.params.id);
		if(!brandId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Brand not found' }
			});
		};

		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ brand: brandId }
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

//WHAT: สร้างแบรนด์ใหม่
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบชื่อซ้ำก่อนเรียก createBrand()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) อ่านชื่อแบรนด์จาก request body
// 3) ตรวจสอบชื่อซ้ำด้วย getBrandByName()
// 4) ถ้าชื่อซ้ำคืน 400
// 5) ถ้าไม่ซ้ำสร้างแบรนด์ใหม่และคืน 201
//EDGE CASES:
// - 400: Brand already exists
// - 500: Internal Server Error
/**
 * @swagger
 * /brands/add:
 *   post:
 *     summary: Create brand
 *     tags:
 *       - Brands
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
 *             properties:
 *               name:
 *                 type: string
 *                 example: Apple
 *     responses:
 *       201:
 *         description: Brand created
 *       400:
 *         description: Brand already exists
 */
router.post('/add', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const brandName = req.body.Name || req.body.name;
		const existingBrand = await brandService.getBrandByName(brandName);
		if(existingBrand){
			return res.status(400)
			.send({
				status: 'error',
				statusCode: 400,
				data:{ message: 'Brand already exists' }
			});
		};

		const brand = await brandService.createBrand({
			Name: brandName
		});
		return res.status(201)
		.send({
			status: 'success',
			statusCode: 201,
			data:{ brand: brand }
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

//WHAT: อัปเดตข้อมูลแบรนด์ตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก updateBrand()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getBrandById() เพื่อตรวจสอบว่าแบรนด์มีอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล สร้าง updateData และเรียก updateBrand()
// 5) คืน 200 พร้อมข้อมูลที่อัปเดตแล้ว
//EDGE CASES:
// - 404: Brand not found
// - 500: Internal Server Error
/**
 * @swagger
 * /brands/update/{id}:
 *   put:
 *     summary: Update brand
 *     tags:
 *       - Brands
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
 *     responses:
 *       200:
 *         description: Brand updated
 *       404:
 *         description: Brand not found
 */
router.put('/update/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const brandId = await brandService.getBrandById(req.params.id);
		if(!brandId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Brand not found' }
			});
		};

		const updateData = {};
		if(req.body.Name || req.body.name){
			updateData.Name = req.body.Name || req.body.name;
		}

		const brand = await brandService.updateBrand(req.params.id, updateData);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ brand: brand }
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

//WHAT: ลบแบรนด์ตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก deleteBrand()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getBrandById() เพื่อตรวจสอบว่าแบรนด์มีอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล ลบแบรนด์และคืน 200 พร้อมข้อความยืนยัน
//EDGE CASES:
// - 404: Brand not found
// - 500: Internal Server Error
/**
 * @swagger
 * /brands/delete/{id}:
 *   delete:
 *     summary: Delete brand
 *     tags:
 *       - Brands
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
 *         description: Brand deleted
 *       404:
 *         description: Brand not found
 */
router.delete('/delete/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const brandId = await brandService.getBrandById(req.params.id);
		if(!brandId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Brand not found' }
			});
		};

		await brandService.deleteBrand(req.params.id);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ message: 'Brand deleted successfully' }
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
