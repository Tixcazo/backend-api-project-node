module.exports = ( sequelize, Datatypes ) => {
    const OrderItem = sequelize.define('OrderItem', {
        
        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        Quantity:{
            type: Datatypes.INTEGER,
            allowNull: false
        },

        Price:{
            type: Datatypes.DECIMAL(10, 2),
            allowNull: false
        }
    },{ timestamps: true });

    //ความสัมพันธ์ระหว่าง OrderItem กับ Product และ Order
    OrderItem.associate = (models) => {
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ OrderItem จะมีความสัมพันธ์กับ Product 
        //ซึ่งหมายความว่าแต่ละ OrderItem จะมี Product เดียว แต่ Product สามารถมีหลาย OrderItem ได้
        OrderItem.belongsTo(models.Product);
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ OrderItem จะมีความสัมพันธ์กับ Order 
        //ซึ่งหมายความว่าแต่ละ OrderItem จะมี Order เดียว แต่ Order สามารถมีหลาย OrderItem ได้
        OrderItem.belongsTo(models.Order);
    };

    return OrderItem;
}