//Brand Model สำหรับเก็บข้อมูลแบรนด์ของสินค้าในระบบ
module.exports = ( sequelize, Datatypes ) => {
    const Brand = sequelize.define('Brand', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoincrement: true
        },

        Name:{
            type: Datatypes.STRING,
            allowNull: false,
            unique: true
        },
    },{ timestamps: false });

    //ความสัมพันธ์ระหว่าง Brand กับ Product
    //associate เป็นฟังก์ชันที่ใช้กำหนดความสัมพันธ์ระหว่างโมเดลต่างๆ ใน Sequelize
    Brand.associate = (models) => {
        //hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ Brand จะมีความสัมพันธ์กับ Product ซึ่งหมายความว่าแต่ละ Brand สามารถมีหลาย Product ได้ แต่ Product จะมี Brand เดียว
        Brand.hasMany(models.Product);
    };

    return Brand;
};