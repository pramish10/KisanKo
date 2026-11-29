import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { PlusIcon, EditIcon, XIcon, AlertTriangleIcon } from "lucide-react";
import toast from "react-hot-toast";
import { useAppContext } from "../../context/AppContext";

export default function SellerProducts() {
    const { currency, products, axios, fetchProducts } = useAppContext();
    const [productToDelete, setProductToDelete] = useState<{ id: string; name: string } | null>(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        fetchProducts();
    }, [fetchProducts]);

    useEffect(() => {
        if (!productToDelete) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !deleting) {
                setProductToDelete(null);
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [productToDelete, deleting]);

    const toggleStock = async (id: string, inStock: boolean) => {
        try {
            const { data } = await axios.post("/api/product/stock", { id, inStock });
            if (data.success) {
                await fetchProducts();
                toast.success(data.message);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        }
    };

    const handleConfirmDelete = async () => {
        if (!productToDelete) return;
        try {
            setDeleting(true);
            const { data } = await axios.post("/api/product/delete", { id: productToDelete.id });
            if (data.success) {
                await fetchProducts();
                toast.success(data.message);
                setProductToDelete(null);
            } else {
                toast.error(data.message);
            }
        } catch (error) {
            const message = error instanceof Error ? error.message : "Something went wrong";
            toast.error(message);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <>
            <div className="bg-white rounded-2xl shadow-sm border border-app-border overflow-hidden">
                <div className="px-6 py-5 border-b border-app-border flex items-center justify-between gap-4 flex-wrap">
                    <h2 className="text-xl font-semibold text-zinc-900">Products</h2>
                    <Link
                        to="/seller/products/new"
                        className="flex items-center gap-2 px-4 py-2 bg-app-green text-white rounded-xl hover:bg-green-950 transition-colors font-medium text-sm"
                    >
                        <PlusIcon className="size-4" /> Add Product
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm whitespace-nowrap">
                        <thead className="bg-app-cream/50 text-zinc-500 uppercase text-xs font-semibold">
                            <tr>
                                <th className="px-6 py-4">Product</th>
                                <th className="px-6 py-4">Price</th>
                                <th className="px-6 py-4">In Stock</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-app-border">
                            {products.length === 0 ? (
                                <tr>
                                    <td colSpan={4} className="px-6 py-8 text-center text-zinc-500">
                                        No products found.
                                    </td>
                                </tr>
                            ) : (
                                products.map((product) => {
                                    const isInStock = (product.inStock ?? true) && product.stock > 0;
                                    return (
                                        <tr key={product._id} className="hover:bg-zinc-50/50 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <img
                                                        src={product.image}
                                                        alt={product.name}
                                                        className="size-12 rounded-lg object-cover bg-app-cream"
                                                    />
                                                    <div>
                                                        <p className="font-semibold text-zinc-900">{product.name}</p>
                                                        <p className="text-xs text-zinc-500">
                                                            {product.category || "Uncategorized"}
                                                        </p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 font-medium">
                                                {currency}
                                                {product.price.toFixed(2)}
                                            </td>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <label className="relative inline-flex items-center cursor-pointer">
                                                        <input
                                                            type="checkbox"
                                                            checked={isInStock}
                                                            onChange={() => toggleStock(product._id, !isInStock)}
                                                            className="sr-only peer"
                                                        />
                                                        <div className="w-11 h-6 bg-zinc-300 rounded-full peer peer-checked:bg-app-green transition-colors duration-200" />
                                                        <span className="dot absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform duration-200 ease-in-out peer-checked:translate-x-5" />
                                                    </label>
                                                    <span
                                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                                                            isInStock
                                                                ? "bg-green-100 text-green-700"
                                                                : "bg-red-100 text-red-700"
                                                        }`}
                                                    >
                                                        {isInStock
                                                            ? `${product.stock} in stock`
                                                            : "Out of stock"}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Link
                                                        to={`/seller/products/${product._id}/edit`}
                                                        title="Edit Product"
                                                        className="p-2 text-zinc-500 hover:text-app-orange bg-zinc-100 hover:bg-orange-50 rounded-lg transition-colors"
                                                    >
                                                        <EditIcon className="size-4" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setProductToDelete({
                                                                id: product._id,
                                                                name: product.name,
                                                            })
                                                        }
                                                        title="Delete Product"
                                                        aria-label={`Delete ${product.name}`}
                                                        className="p-2 text-zinc-500 hover:text-red-600 bg-zinc-100 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                                    >
                                                        <XIcon className="size-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {productToDelete &&
                createPortal(
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="delete-product-title"
                        className="fixed inset-0 bg-black/50 backdrop-blur-[2px] z-[100] flex-center p-4"
                        onClick={() => !deleting && setProductToDelete(null)}
                    >
                        <div
                            className="bg-white rounded-2xl p-6 w-full max-w-xs shadow-2xl border border-app-border text-center animate-fade-in"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="size-12 rounded-full bg-red-100 text-red-600 flex-center mx-auto mb-4">
                                <AlertTriangleIcon className="size-6" />
                            </div>
                            <h3
                                id="delete-product-title"
                                className="text-lg font-semibold text-zinc-900 mb-2"
                            >
                                Delete Product?
                            </h3>
                            <p className="text-sm text-zinc-500 mb-6 leading-relaxed">
                                Do you really want to delete{" "}
                                <span className="font-semibold text-zinc-900">
                                    &ldquo;{productToDelete.name}&rdquo;
                                </span>
                                ? This action cannot be undone.
                            </p>
                            <div className="flex gap-2.5">
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => setProductToDelete(null)}
                                    className="flex-1 py-2.5 text-sm font-medium text-zinc-700 bg-zinc-100 rounded-xl hover:bg-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={handleConfirmDelete}
                                    className="flex-1 py-2.5 text-sm font-medium text-white bg-red-600 rounded-xl hover:bg-red-700 transition-colors cursor-pointer disabled:opacity-50"
                                >
                                    {deleting ? "Deleting..." : "Delete"}
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </>
    );
}
