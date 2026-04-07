"use client";

import { useState, useEffect } from "react";
import { format, isPast, differenceInDays } from "date-fns";
import {
  Package,
  Trash2,
  Check,
  Calendar,
  AlertCircle,
  Filter,
  ArrowLeft,
  Refrigerator,
  Snowflake,
  Coffee,
  Pill,
  Archive,
  Inbox,
} from "lucide-react";

const CATEGORIES = [
  { value: "all", label: "All Products", icon: Inbox },
  { value: "pantry", label: "Pantry", icon: Archive },
  { value: "fridge", label: "Fridge", icon: Refrigerator },
  { value: "freezer", label: "Freezer", icon: Snowflake },
  { value: "medicine", label: "Medicine", icon: Pill },
  { value: "beverages", label: "Beverages", icon: Coffee },
];

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [showConsumed, setShowConsumed] = useState(false);

  useEffect(() => {
    fetchProducts();
  }, [selectedCategory, showConsumed]);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (selectedCategory !== "all") {
        params.append("category", selectedCategory);
      }
      params.append("includeConsumed", showConsumed);

      const response = await fetch(`/api/products?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch products");
      }

      const data = await response.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete product");
      }

      fetchProducts();
    } catch (error) {
      console.error("Error deleting product:", error);
      alert("Failed to delete product");
    }
  };

  const handleToggleConsumed = async (id, currentStatus) => {
    try {
      const response = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          is_consumed: !currentStatus,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update product");
      }

      fetchProducts();
    } catch (error) {
      console.error("Error updating product:", error);
      alert("Failed to update product");
    }
  };

  const getExpiryStatus = (expiryDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(expiryDate);
    expiry.setHours(0, 0, 0, 0);

    const isExpired = isPast(expiry) && expiry.getTime() !== today.getTime();
    const daysRemaining = differenceInDays(expiry, today);

    if (isExpired) {
      return {
        status: "expired",
        color: "red",
        message: `Expired ${Math.abs(daysRemaining)} days ago`,
      };
    } else if (daysRemaining <= 7) {
      return {
        status: "expiring-soon",
        color: "yellow",
        message: `${daysRemaining} days remaining`,
      };
    } else {
      return {
        status: "fresh",
        color: "green",
        message: `${daysRemaining} days remaining`,
      };
    }
  };

  const getCategoryIcon = (category) => {
    const cat = CATEGORIES.find((c) => c.value === category);
    return cat ? cat.icon : Archive;
  };

  const stats = {
    total: products.filter((p) => !p.is_consumed).length,
    expired: products.filter(
      (p) =>
        !p.is_consumed && getExpiryStatus(p.expiry_date).status === "expired",
    ).length,
    expiringSoon: products.filter(
      (p) =>
        !p.is_consumed &&
        getExpiryStatus(p.expiry_date).status === "expiring-soon",
    ).length,
    fresh: products.filter(
      (p) =>
        !p.is_consumed && getExpiryStatus(p.expiry_date).status === "fresh",
    ).length,
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 md:px-6 lg:px-8">
      <style jsx global>{`
        .font-barlow {
          font-family: "Barlow", sans-serif;
        }

        .font-inter {
          font-family: "Inter", sans-serif;
        }
      `}</style>

      <div className="max-w-6xl mx-auto">
        <div className="mb-8">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 mb-4 font-inter text-sm"
          >
            <ArrowLeft size={16} />
            Back to Calculator
          </a>

          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-purple-600 rounded-3xl flex items-center justify-center">
                  <Package size={20} className="text-white" />
                </div>
                <h1 className="font-barlow text-3xl md:text-4xl font-semibold text-gray-800 dark:text-white">
                  My Products
                </h1>
              </div>
              <p className="font-inter text-gray-600 dark:text-gray-400 text-sm md:text-base">
                Track and manage your product inventory
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-4 md:p-6">
            <div className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-1">
              Total Active
            </div>
            <div className="font-barlow text-2xl md:text-3xl font-semibold text-gray-800 dark:text-white">
              {stats.total}
            </div>
          </div>

          <div className="bg-green-50 dark:bg-green-900/20 rounded-3xl p-4 md:p-6">
            <div className="font-inter text-sm text-green-700 dark:text-green-400 mb-1">
              Fresh
            </div>
            <div className="font-barlow text-2xl md:text-3xl font-semibold text-green-800 dark:text-green-300">
              {stats.fresh}
            </div>
          </div>

          <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-3xl p-4 md:p-6">
            <div className="font-inter text-sm text-yellow-700 dark:text-yellow-400 mb-1">
              Expiring Soon
            </div>
            <div className="font-barlow text-2xl md:text-3xl font-semibold text-yellow-800 dark:text-yellow-300">
              {stats.expiringSoon}
            </div>
          </div>

          <div className="bg-red-50 dark:bg-red-900/20 rounded-3xl p-4 md:p-6">
            <div className="font-inter text-sm text-red-700 dark:text-red-400 mb-1">
              Expired
            </div>
            <div className="font-barlow text-2xl md:text-3xl font-semibold text-red-800 dark:text-red-300">
              {stats.expired}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <Filter size={20} className="text-gray-600 dark:text-gray-400" />
            <h2 className="font-barlow text-lg font-semibold text-gray-800 dark:text-white">
              Filters
            </h2>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              {CATEGORIES.map((category) => {
                const Icon = category.icon;
                return (
                  <button
                    key={category.value}
                    onClick={() => setSelectedCategory(category.value)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl font-inter text-sm font-medium transition-all ${
                      selectedCategory === category.value
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
                    }`}
                  >
                    <Icon size={20} />
                    <span className="text-xs">{category.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="showConsumed"
                checked={showConsumed}
                onChange={(e) => setShowConsumed(e.target.checked)}
                className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label
                htmlFor="showConsumed"
                className="font-inter text-sm text-gray-700 dark:text-gray-300"
              >
                Show consumed products
              </label>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="font-inter text-gray-600 dark:text-gray-400">
                Loading products...
              </p>
            </div>
          </div>
        ) : products.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-12 text-center">
            <Package
              size={48}
              className="text-gray-400 dark:text-gray-600 mx-auto mb-4"
            />
            <h3 className="font-barlow text-xl font-semibold text-gray-800 dark:text-white mb-2">
              No products found
            </h3>
            <p className="font-inter text-gray-600 dark:text-gray-400 mb-6">
              Start tracking products by scanning barcodes or entering details
              manually
            </p>
            <a
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-2xl font-inter font-medium transition-all"
            >
              <Calendar size={16} />
              Go to Calculator
            </a>
          </div>
        ) : (
          <div className="space-y-4">
            {products.map((product) => {
              const expiryStatus = getExpiryStatus(product.expiry_date);
              const CategoryIcon = getCategoryIcon(product.category);

              return (
                <div
                  key={product.id}
                  className={`bg-white dark:bg-gray-800 rounded-3xl p-6 transition-all ${
                    product.is_consumed ? "opacity-60" : ""
                  }`}
                >
                  <div className="flex flex-col md:flex-row gap-4">
                    {product.image_url && (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        className="w-20 h-20 rounded-2xl object-cover"
                      />
                    )}

                    <div className="flex-1">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <h3
                              className={`font-barlow text-lg md:text-xl font-semibold ${
                                product.is_consumed
                                  ? "text-gray-500 dark:text-gray-600 line-through"
                                  : "text-gray-800 dark:text-white"
                              }`}
                            >
                              {product.name}
                            </h3>
                            {product.is_consumed && (
                              <span className="px-2 py-1 bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400 text-xs font-inter rounded-full">
                                Consumed
                              </span>
                            )}
                          </div>
                          {product.brand && (
                            <p className="font-inter text-sm text-gray-600 dark:text-gray-400">
                              {product.brand}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 dark:bg-gray-700 rounded-full">
                          <CategoryIcon
                            size={14}
                            className="text-gray-600 dark:text-gray-400"
                          />
                          <span className="font-inter text-xs text-gray-600 dark:text-gray-400 capitalize">
                            {product.category}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-4 mb-3">
                        <div className="flex items-center gap-2">
                          <Calendar
                            size={14}
                            className="text-gray-500 dark:text-gray-500"
                          />
                          <span className="font-inter text-xs text-gray-600 dark:text-gray-400">
                            Mfg:{" "}
                            {format(
                              new Date(product.manufacturing_date),
                              "MMM dd, yyyy",
                            )}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <AlertCircle
                            size={14}
                            className={`${
                              expiryStatus.color === "red"
                                ? "text-red-500"
                                : expiryStatus.color === "yellow"
                                  ? "text-yellow-500"
                                  : "text-green-500"
                            }`}
                          />
                          <span
                            className={`font-inter text-xs font-medium ${
                              expiryStatus.color === "red"
                                ? "text-red-600 dark:text-red-400"
                                : expiryStatus.color === "yellow"
                                  ? "text-yellow-600 dark:text-yellow-400"
                                  : "text-green-600 dark:text-green-400"
                            }`}
                          >
                            Exp:{" "}
                            {format(
                              new Date(product.expiry_date),
                              "MMM dd, yyyy",
                            )}{" "}
                            • {expiryStatus.message}
                          </span>
                        </div>
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() =>
                            handleToggleConsumed(
                              product.id,
                              product.is_consumed,
                            )
                          }
                          className={`flex items-center gap-2 px-4 py-2 rounded-2xl font-inter text-sm font-medium transition-all ${
                            product.is_consumed
                              ? "bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600"
                              : "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50"
                          }`}
                        >
                          <Check size={16} />
                          {product.is_consumed
                            ? "Mark as Active"
                            : "Mark as Consumed"}
                        </button>

                        <button
                          onClick={() => handleDelete(product.id)}
                          className="flex items-center gap-2 px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-2xl font-inter text-sm font-medium hover:bg-red-200 dark:hover:bg-red-900/50 transition-all"
                        >
                          <Trash2 size={16} />
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
