const { OrderItem, Product} = require('../models');

class OrderItemService{

    //ฟังก์ชัน createOrderItem ใช้สำหรับสร้างรายการสินค้าในคำสั่งซื้อ โดยรับ OrderId และ items เป็นพารามิเตอร์ ซึ่ง items เป็นอาร์เรย์ของวัตถุที่ประกอบด้วยข้อมูลของสินค้าแต่ละรายการในคำสั่งซื้อ
    async createOrderItem(OrderId, items){

        try{
            //ใช้เมธอด bulkCreate ของ Sequelize เพื่อสร้างรายการสินค้าในคำสั่งซื้อทั้งหมดในครั้งเดียว โดยการแมปผ่าน items 
            //เพื่อสร้างอาร์เรย์ของวัตถุที่มีข้อมูล OrderId, ProductId, Quantity และ Price สำหรับแต่ละรายการ
            const orderItems = await OrderItem.bulkCreate(items.map(item => ({
                OrderId,
                ProductId: item.productId,
                Quantity: item.quantity,
                Price: item.price
            }))
        );


        
            return orderItems;

        }catch(error){
            console.error('Error creating order items:', error);
            throw error;
        };
    };

    //ฟังก์ชัน getAllOrderItems ใช้สำหรับดึงข้อมูลรายการสินค้าในคำสั่งซื้อทั้งหมด โดยรับ OrderId เป็นพารามิเตอร์ และใช้เมธอด findAll ของ Sequelize 
    //เพื่อค้นหาข้อมูลในตาราง OrderItem ที่มี OrderId ตรงกับพารามิเตอร์ที่ส่งเข้ามา
    //และกำหนดให้รวมข้อมูลของ Product ด้วยเพื่อให้สามารถเข้าถึงรายละเอียดของสินค้าในแต่ละรายการได้
    async getAllOrderItems(OrderId){

        try{
            return await OrderItem.findAll({
                where: { OrderId }
            });

        }catch(error){
            console.error('Error fetching order items:', error);
            throw error;
        };
    };

    //ฟังก์ชัน getOrderItemById ใช้สำหรับดึงข้อมูลรายการสินค้าในคำสั่งซื้อโดยใช้ ID ของรายการสินค้าเป็นพารามิเตอร์ และใช้เมธอด findByPk ของ Sequelize 
    //เพื่อค้นหาข้อมูลในตาราง OrderItem ที่มี ID ตรงกับพารามิเตอร์ที่ส่งเข้ามา
    //และกำหนดให้รวมข้อมูลของ Product ด้วยเพื่อให้สามารถเข้าถึงรายละเอียดของสินค้าในรายการนั้นได้
    async getOrderItemById(orderItemId){

        try{
            return await OrderItem.findByPk(orderItemId, {
                include: [Product]
            })
        }catch(error){
            console.error('Error fetching order item:', error);
            throw error;
        };
    };

    //ฟังก์ชัน updateOrderItem ใช้สำหรับอัปเดตข้อมูลรายการสินค้าในคำสั่งซื้อ โดยรับ orderItemId และ itemData เป็นพารามิเตอร์ ซึ่ง itemData เป็นวัตถุที่ประกอบด้วยข้อมูลที่ต้องการอัปเดตในรายการสินค้า
    //ฟังก์ชันนี้จะค้นหาข้อมูลรายการสินค้าในตาราง OrderItem ที่มี ID ตรงกับ orderItemId โดยใช้เมธอด findByPk ของ Sequelize 
    //และถ้าพบข้อมูลรายการสินค้านั้น จะทำการอัปเดตข้อมูลด้วย itemData โดยใช้เมธอด update ของ Sequelize
    async updateOrderItem(orderItemId, itemData){

        try{
            const orderItem = await OrderItem.findByPk(orderItemId);
            if(!orderItem){
                throw new Error('Order item not found');
            }

            return await orderItem.update(itemData);

        }catch(error){
            console.error('Error updating order item:', error);
            throw error;
        };
    };

    //ฟังก์ชัน deleteOrderItem ใช้สำหรับลบรายการสินค้าในคำสั่งซื้อ โดยรับ orderItemId เป็นพารามิเตอร์ และใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาข้อมูลในตาราง OrderItem ที่มี ID ตรงกับ orderItemId
    //และถ้าพบข้อมูลรายการสินค้านั้น จะทำการลบข้อมูลด้วยเมธอด destroy ของ Sequelize
    async deleteOrderItem(orderItemId){

        try{
            const orderItem = await OrderItem.findByPk(orderItemId);
            if(!orderItem){
                throw new Error('Order item not found');
            }
            return await orderItem.destroy();

        }catch(error){
            console.error('Error deleting order item:', error);
            throw error;
        };
    };

    //ฟังก์ชัน calculateOrderTotal ใช้สำหรับคำนวณยอดรวมของคำสั่งซื้อ โดยรับ OrderId เป็นพารามิเตอร์ และใช้เมธอด findAll ของ Sequelize 
    //เพื่อค้นหาข้อมูลในตาราง OrderItem ที่มี OrderId ตรงกับพารามิเตอร์ที่ส่งเข้ามา
    //จากนั้นใช้เมธอด reduce ของอาร์เรย์เพื่อคำนวณยอดรวมของคำสั่งซื้อโดยการคูณ Quantity กับ Price ของแต่ละรายการสินค้าและบวกเข้าด้วยกัน
    async calculateOrderTotal(OrderId){

        try{
            const orderItems = await OrderItem.findAll({
                where: { OrderId }
            });

            return orderItems.reduce((total, item) => total + (item.Quantity * item.Price), 0);

        }catch(error){
            console.error('Error calculating order total:', error);
            throw error;
        };
    };
};

module.exports = new OrderItemService();