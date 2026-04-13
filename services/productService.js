//Product Service คือส่วนที่รับผิดชอบในการจัดการข้อมูลสินค้า ในระบบนี้เราจะสร้างฟังก์ชันต่างคลาสสิคแบบ 
//CRUD (Create, Read, Update, Delete) เพื่อจัดการข้อมูลสินค้าในฐานข้อมูล
const {Product, Brand} = require('../models')

//ProductService เป็นคลาสที่มีฟังก์ชันต่างๆ ที่ใช้ในการจัดการข้อมูลสินค้า
//การที่เราใช้ class ทำให้เราสามารถสร้างอินสแตนซ์ของ ProductService และเรียกใช้ฟังก์ชันต่างๆ ได้อย่างง่ายดาย
class ProductService{

    //ฟังก์ชัน createProduct ใช้สำหรับสร้างสินค้าใหม่ในฐานข้อมูล โดยรับข้อมูลสินค้าเป็นพารามิเตอร์และใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง Product
    async createProduct(productData){
        return await Product.create(productData)
    };

    //ฟังก์ชัน getAllProducts ใช้สำหรับดึงข้อมูลสินค้าทั้งหมดจากฐานข้อมูล โดยใช้เมธอด findAll ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Brand ด้วย
    async getAllProducts(){
        return await Product.findAll({
            attributes: ['Id', 'Name', 'Description', 'quantity', 'Price', 'BrandId'],
            include: [Brand]
        });
    };

    //ฟังก์ชัน getProductById ใช้สำหรับดึงข้อมูลสินค้าตาม ID โดยใช้เมธอด findByPk ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Brand ด้วย
    async getProductById(productId){
        return await Product.findByPk(productId, {
            attributes: ['Id', 'Name', 'Description', 'quantity', 'Price', 'BrandId'],
            include: [Brand]
        });
    };

    //ฟังก์ชัน getProductByName ใช้สำหรับดึงข้อมูลสินค้าตามชื่อ โดยใช้เมธอด findOne ของ Sequelize และกำหนดเงื่อนไขในการค้นหาด้วย where รวมถึงกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Brand ด้วย
    async getProductByName(productName){
        return await Product.findOne({
            where: { Name: productName },
            attributes: ['Id', 'Name', 'Description', 'quantity', 'Price', 'BrandId'],
            include: [Brand]
        });
    };

    //ฟังก์ชัน updateProduct ใช้สำหรับอัปเดตข้อมูลสินค้าตาม ID โดยรับข้อมูลสินค้าใหม่เป็นพารามิเตอร์และใช้เมธอด update ของ Sequelize เพื่อแก้ไขข้อมูลในตาราง Product
    async updateProduct(productId, productData){
        const product = await Product.findByPk(productId);
        return await product.update(productData);
    };

    //ฟังก์ชัน updateProductQuantity ใช้สำหรับอัปเดตจำนวนสินค้าคงเหลือในสต็อก โดยรับ productId และ quantity เป็นพารามิเตอร์ และใช้เมธอด 
    //findByPk ของ Sequelize เพื่อค้นหาสินค้าและเมธอด update เพื่อแก้ไขข้อมูลในตาราง Product
    async updateProductQuantity(productId, quantity){
        
        try{
            const product = await Product.findByPk(productId);

            if(!product){
                throw new Error('Product not found');
            };

            return await product.update({ 
                quantity: product.quantity + quantity
            });

        }catch(error){
            console.error('Error updating product quantity:', error);
            throw error;
        }
    }

    //ฟังก์ชัน deleteProduct ใช้สำหรับลบสินค้าตาม ID โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาสินค้าและเมธอด destroy เพื่อทำการลบข้อมูลจากตาราง Product
    async deleteProduct(productId){
        const product = await Product.findByPk(productId);
        return await product.destroy();
    };
};

//ถ้าเราใช้ module.exports = ProductService; เราจะต้องสร้างอินสแตนซ์ของ ProductService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new ProductService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ ProductService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new ProductService();
