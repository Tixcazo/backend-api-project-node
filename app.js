var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
const swaggerUi = require('swagger-ui-express');
const swaggerSpec = require('./config/swagger');
const seedDatabase = require('./middleware/seedDataControl');
var db = require('./models');


db.sequelize.sync({ force: false })
.then(async () => {
  console.log('Database synchronized successfully.');
  await seedDatabase.seedDataControl();
})
.catch((err) => {
  console.error('Error synchronizing database:', err);
});

var userRouter = require('./routes/userRoute');
var authRouter = require('./routes/authRoute');
var productRouter = require('./routes/productRoute');
var brandRouter = require('./routes/brandRoute');
var roleRouter = require('./routes/roleRoute');
var orderRouter = require('./routes/orderRoute');
var cartRouter = require('./routes/cartRoute');

var app = express();

// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'jade');

app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));


app.use('/users', userRouter);
app.use('/auth', authRouter);
app.use('/products', productRouter);
app.use('/brands', brandRouter);
app.use('/roles', roleRouter);
app.use('/orders', orderRouter);
app.use('/carts', cartRouter);

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));



// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
