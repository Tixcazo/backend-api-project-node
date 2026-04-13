//Order Model สำหรับเก็บข้อมูลการสั่งซื้อในระบบ
module.exports = ( sequelize, Datatypes ) => {
    const Order = sequelize.define('Order', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        Order_Number:{
            type: Datatypes.STRING(50),
            unique: true,
            allowNull: false
        },

        Total_Amount:{
            type: Datatypes.DECIMAL(10, 2),
            allowNull: false
        },

        Status:{
            type: Datatypes.ENUM('In Progress', 'Completed', 'Cancelled'),
            allowNull: false,
            defaultValue: 'In Progress'
        }
    },{ timestamps: true });

    //ความสัมพันธ์ระหว่าง Order กับ User
    //associate เป็นฟังก์ชันที่ใช้กำหนดความสัมพันธ์ระหว่างโมเดลต่างๆ ใน Sequelize
    Order.associate = (models) => {
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ Order จะมีความสัมพันธ์กับ User ซึ่งหมายความว่าแต่ละ Order จะมี User เดียว แต่ User สามารถมีหลาย Order ได้
        Order.belongsTo(models.User);
        //hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ Order จะมีความสัมพันธ์กับ OrderItem ซึ่งหมายความว่าแต่ละ Order สามารถมีหลาย OrderItem ได้ แต่ OrderItem จะมีเพียง Order เดียว
        Order.hasMany(models.OrderItem);
    };

    return Order;
};