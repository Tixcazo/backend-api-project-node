//Brand Service คือส่วนที่รับผิดชอบในการจัดการข้อมูลแบรนด์ ในระบบนี้เราจะสร้างฟังก์ชันต่างคลาสสิคแบบ 
//CRUD (Create, Read, Update, Delete) เพื่อจัดการข้อมูลแบรนด์ในฐานข้อมูล
const {Brand, Product} = require('../models')

//BrandService เป็นคลาสที่มีฟังก์ชันต่างๆ ที่ใช้ในการจัดการข้อมูลแบรนด์
//การที่เราใช้ class ทำให้เราสามารถสร้างอินสแตนซ์ของ BrandService และเรียกใช้ฟังก์ชันต่างๆ ได้อย่างง่ายดาย
class BrandService{

    //ฟังก์ชัน createBrand ใช้สำหรับสร้างแบรนด์ใหม่ในฐานข้อมูล โดยรับข้อมูลแบรนด์เป็นพารามิเตอร์และใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง Brand
    async createBrand(brandData){
        return await Brand.create(brandData)
    };

    //ฟังก์ชัน getAllBrands ใช้สำหรับดึงข้อมูลแบรนด์ทั้งหมดจากฐานข้อมูล โดยใช้เมธอด findAll ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Product ด้วย
    async getAllBrands(){
        return await Brand.findAll({
            attributes: ['Id', 'Name'],
            include: [Product]
        });
    };

    //ฟังก์ชัน getBrandById ใช้สำหรับดึงข้อมูลแบรนด์ตาม ID โดยใช้เมธอด findByPk ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Product ด้วย
    async getBrandById(brandId){
        return await Brand.findByPk(brandId, {
            attributes: ['Id', 'Name'],
            include: [Product]
        });
    };

    //ฟังก์ชัน getBrandByName ใช้สำหรับดึงข้อมูลแบรนด์ตามชื่อ โดยใช้เมธอด findOne ของ Sequelize และกำหนดเงื่อนไขในการค้นหาด้วย where รวมถึงกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Product ด้วย
    async getBrandByName(brandName){
        return await Brand.findOne({
            where: { Name: brandName },
            attributes: ['Id', 'Name'],
            include: [Product]
        });
    };

    //ฟังก์ชัน updateBrand ใช้สำหรับอัปเดตข้อมูลแบรนด์ตาม ID โดยรับข้อมูลแบรนด์ใหม่เป็นพารามิเตอร์และใช้เมธอด update ของ Sequelize เพื่อแก้ไขข้อมูลในตาราง Brand
    async updateBrand(brandId, brandData){
        const brand = await Brand.findByPk(brandId);
        return await brand.update(brandData);
    };

    //ฟังก์ชัน deleteBrand ใช้สำหรับลบแบรนด์ตาม ID โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาแบรนด์และเมธอด destroy เพื่อทำการลบข้อมูลจากตาราง Brand
    async deleteBrand(brandId){
        const brand = await Brand.findByPk(brandId);
        return await brand.destroy();
    };
};

//ถ้าเราใช้ module.exports = BrandService; เราจะต้องสร้างอินสแตนซ์ของ BrandService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new BrandService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ BrandService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new BrandService();
