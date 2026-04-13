//Product Model สำหรับเก็บข้อมูลสินค้าในระบบ
module.exports = ( sequelize, Datatypes ) => {
    const Product = sequelize.define('Product', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        Name:{
            type: Datatypes.STRING,
            allowNull: false
        },

        Description:{
            type: Datatypes.TEXT,
            allowNull: true
        },

        Quantity:{
            type: Datatypes.INTEGER,
            allowNull: false,
            defaultValue: 0
        },

        Price:{
            type: Datatypes.DECIMAL(10, 2),
            allowNull: false
        }

    },{ timestamps: true });

    //ความสัมพันธ์ระหว่าง Product กับ Brand
    //associate เป็นฟังก์ชันที่ใช้กำหนดความสัมพันธ์ระหว่างโมเดลต่างๆ ใน Sequelize
    Product.associate = (models) => {
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ Product 
        //จะมีความสัมพันธ์กับ Brand ซึ่งหมายความว่าแต่ละ Product จะมี Brand เดียว แต่ Brand สามารถมีหลาย Product ได้
        Product.belongsTo(models.Brand);
        //hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ Product จะมีความสัมพันธ์กับ OrderItem ซึ่งหมายความว่าแต่ละ Product สามารถมีหลาย OrderItem ได้ แต่ OrderItem จะมีเพียง Product เดียว
        Product.hasMany(models.OrderItem);

    };

    return Product;
};