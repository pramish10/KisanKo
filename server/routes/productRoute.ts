import express from "express";
import { upload } from "../configs/multer.js";
import authSeller from "../middlewares/authSeller.js";
import { addProduct, changeStock, deleteProduct, productById, productList, updateProduct } from "../controllers/productController.js";

const productRouter = express.Router();

productRouter.post('/add', upload.array('images'), authSeller, addProduct);
productRouter.post('/update', authSeller, upload.array('images'), updateProduct);
productRouter.post('/delete', authSeller, deleteProduct);
productRouter.get('/list', productList);
productRouter.get('/id', productById);
productRouter.post('/stock', authSeller, changeStock);

export default productRouter;
