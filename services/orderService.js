const { Order, OrderItem, Product } = require('../models');
const { generateOrderNumber } = require('../middleware/helpers');

class OrderService{

    //ฟังก์ชัน createOrder ใช้สำหรับสร้างคำสั่งซื้อใหม่ โดยรับ userId และ cartItems เป็นพารามิเตอร์
    async createOrder(UserId, cartItems){

        try{
            const orderNumber = generateOrderNumber();
            const order = await Order.create({
                UserId,
                Order_Number: orderNumber,
            });

            //ใช้ for...of เพื่อวนลูปผ่าน cartItems และสร้าง OrderItem สำหรับแต่ละรายการในคำสั่งซื้อ โดยใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง OrderItem
            for( const item of cartItems ){
                await OrderItem.create({
                    OrderId: order.Id,
                    ProductId: item.ProductId,
                    Quantity: item.Quantity,
                    Price: item.Price
                });
            }

            return order;

        }catch(error){

            console.error('Error creating order:', error);
            throw error;
        }
        
    };

    //ฟังก์ชัน getAllOrders ใช้สำหรับดึงข้อมูลคำสั่งซื้อทั้งหมดจากฐานข้อมูล โดยใช้เมธอด findAll ของ Sequelize และกำหนดให้รวมข้อมูลของ OrderItem ด้วย
    async getAllOrders(){

        try{
            return await Order.findAll({
                include: [OrderItem]
            })

        }catch(error){
            console.error('Error fetching orders:', error);
            throw error;
        };
    };

    //ฟังก์ชัน getOrderById ใช้สำหรับดึงข้อมูลคำสั่งซื้อโดยใช้ ID ของคำสั่งซื้อเป็นพารามิเตอร์ และสามารถระบุ userId เพื่อกรองคำสั่งซื้อที่เกี่ยวข้องกับผู้ใช้เฉพาะได้ โดยใช้เมธอด 
    //findOne ของ Sequelize และกำหนดให้รวมข้อมูลของ OrderItem และ Product ด้วย
    async getOrderById(orderId, UserId = null ){

        try{
            //สร้างเงื่อนไขในการค้นหาคำสั่งซื้อ โดยเริ่มต้นด้วยการกำหนดเงื่อนไขสำหรับ ID ของคำสั่งซื้อ และถ้ามีการระบุ userId เข้ามา ก็จะเพิ่มเงื่อนไขสำหรับ UserId ด้วย
            const userCondition = { Id: orderId };
            if(UserId){
                userCondition.UserId = UserId;
            }
            return await Order.findOne({
                where: userCondition,
                include:[{
                    model: OrderItem,
                    include: [{
                        model: Product,
                        attributes: ['Id', 'Name', 'Description', 'quantity', 'Price']
                    }]
                }]
            })

        }catch(error){
            console.error('Error fetching order:', error);
            throw error;
        };
    };

    //ฟังก์ชัน getUserOrders ใช้สำหรับดึงข้อมูลคำสั่งซื้อทั้งหมดของผู้ใช้โดยใช้ userId เป็นพารามิเตอร์ โดยใช้เมธอด findAll ของ Sequelize 
    //และกำหนดเงื่อนไขในการค้นหาด้วย where รวมถึงกำหนดให้รวมข้อมูลของ OrderItem และ Product ด้วย
    async getUserOrders(UserId){

        try{
            return await Order.findAll({
                where: { UserId },
                include:[{
                    model: OrderItem,
                    include: [Product]
                }]
            });

        }catch(error){
            console.error('Error fetching user orders:', error);
            throw error;

        };
    };

    //ฟังก์ชัน updateOrder ใช้สำหรับอัปเดตข้อมูลคำสั่งซื้อโดยใช้ orderId เป็นพารามิเตอร์ และรับข้อมูลที่ต้องการอัปเดตในรูปแบบของ UpdateData 
    //ซึ่งเป็นอ็อบเจ็กต์ที่ประกอบด้วยฟิลด์ที่ต้องการแก้ไข โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาคำสั่งซื้อและเมธอด update เพื่อแก้ไขข้อมูลในตาราง Order
    async updateOrder(orderId, UpdateData){

        try{
            const order = await Order.findByPk(orderId);
            if(!order){
                throw new Error('Order not found');
            }

            return await order.update(UpdateData);

        }catch(error){
            console.error('Error updating order:', error);
            throw error;
        }
    }

    //ฟังก์ชัน updateOrderStatus ใช้สำหรับอัปเดตสถานะของคำสั่งซื้อโดยใช้ orderId เป็นพารามิเตอร์และรับสถานะใหม่เป็นพารามิเตอร์ 
    //โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาคำสั่งซื้อและเมธอด update เพื่อแก้ไขข้อมูลในตาราง Order
    async updateOrderStatus(orderId, Status){

        try{
            const order = await Order.findByPk(orderId);
            if(!order){
                throw new Error('Order not found');
            }

            return await order.update({ Status });

        }catch(error){
            console.error('Error updating order status:', error);
            throw error;
        };
    };

    //ฟังก์ชัน deleteOrder ใช้สำหรับลบคำสั่งซื้อโดยใช้ orderId เป็นพารามิเตอร์ โดยใช้เมธอด findByPk 
    //ของ Sequelize เพื่อค้นหาคำสั่งซื้อและเมธอด destroy เพื่อทำการลบข้อมูลจากตาราง Order
    async deleteOrder(orderId){

        try{
            const order = await Order.findByPk(orderId);
            if(!order){
                throw new Error('Order not found');
            }

            return await order.destroy();

        }catch(error){
            console.error('Error deleting order:', error);
            throw error;
        };
    };
};

//ถ้าเราใช้ module.exports = OrderService; เราจะต้องสร้างอินสแตนซ์ของ OrderService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new OrderService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ OrderService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new OrderService();