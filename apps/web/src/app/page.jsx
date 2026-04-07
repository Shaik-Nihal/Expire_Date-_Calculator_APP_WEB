"use client";

import { useState, useEffect } from "react";
import {
  addMonths,
  addDays,
  differenceInDays,
  differenceInMonths,
  isPast,
  format,
  isValid,
  parse,
} from "date-fns";
import {
  Calendar,
  Clock,
  AlertCircle,
  CheckCircle,
  Camera,
  Loader2,
  Info,
  Save,
  Package,
  Refrigerator,
  Snowflake,
  Coffee,
  Pill,
  Archive,
  X,
} from "lucide-react";
import BarcodeScanner from "../components/BarcodeScanner";

const CATEGORIES = [
  { value: "pantry", label: "Pantry", icon: Archive },
  { value: "fridge", label: "Fridge", icon: Refrigerator },
  { value: "freezer", label: "Freezer", icon: Snowflake },
  { value: "medicine", label: "Medicine", icon: Pill },
  { value: "beverages", label: "Beverages", icon: Coffee },
];

export default function ExpireDateCalculator() {
  const currentDate = new Date();

  // Manufacturing date inputs - start empty
  const [mfgYear, setMfgYear] = useState("");
  const [mfgMonth, setMfgMonth] = useState("");
  const [mfgDay, setMfgDay] = useState("");

  // Best before inputs - start empty
  const [bestBeforeType, setBestBeforeType] = useState("months");
  const [bestBeforeMonths, setBestBeforeMonths] = useState("");
  const [bestBeforeYear, setBestBeforeYear] = useState("");
  const [bestBeforeMonth, setBestBeforeMonth] = useState("");
  const [bestBeforeDay, setBestBeforeDay] = useState("");

  // Results
  const [expiryDate, setExpiryDate] = useState(null);
  const [remainingMonths, setRemainingMonths] = useState(null);
  const [remainingDays, setRemainingDays] = useState(null);
  const [isExpired, setIsExpired] = useState(false);
  const [isExpiringSoon, setIsExpiringSoon] = useState(false);

  // Barcode scanner state
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);
  const [productInfo, setProductInfo] = useState(null);
  const [scanError, setScanError] = useState(null);
  const [noExpiryFound, setNoExpiryFound] = useState(false);

  // Save product state
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("pantry");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Generate year options (past 5 years to next 10 years)
  const yearOptions = [];
  for (
    let i = currentDate.getFullYear() - 5;
    i <= currentDate.getFullYear() + 10;
    i++
  ) {
    yearOptions.push(i);
  }

  // Month options
  const monthOptions = [
    { value: 1, label: "January" },
    { value: 2, label: "February" },
    { value: 3, label: "March" },
    { value: 4, label: "April" },
    { value: 5, label: "May" },
    { value: 6, label: "June" },
    { value: 7, label: "July" },
    { value: 8, label: "August" },
    { value: 9, label: "September" },
    { value: 10, label: "October" },
    { value: 11, label: "November" },
    { value: 12, label: "December" },
  ];

  // Day options (1-31)
  const dayOptions = [];
  for (let i = 1; i <= 31; i++) {
    dayOptions.push(i);
  }

  // Calculate expiry date and remaining time
  useEffect(() => {
    // Reset if dates are not fully entered
    if (!mfgYear || !mfgMonth || !mfgDay) {
      setExpiryDate(null);
      setRemainingMonths(null);
      setRemainingDays(null);
      setIsExpired(false);
      setIsExpiringSoon(false);
      return;
    }

    if (bestBeforeType === "months" && !bestBeforeMonths) {
      setExpiryDate(null);
      setRemainingMonths(null);
      setRemainingDays(null);
      setIsExpired(false);
      setIsExpiringSoon(false);
      return;
    }

    if (
      bestBeforeType === "date" &&
      (!bestBeforeYear || !bestBeforeMonth || !bestBeforeDay)
    ) {
      setExpiryDate(null);
      setRemainingMonths(null);
      setRemainingDays(null);
      setIsExpired(false);
      setIsExpiringSoon(false);
      return;
    }

    try {
      const manufacturingDate = new Date(mfgYear, mfgMonth - 1, mfgDay);

      if (!isValid(manufacturingDate)) {
        return;
      }

      let calculatedExpiryDate;

      if (bestBeforeType === "months") {
        calculatedExpiryDate = addMonths(manufacturingDate, bestBeforeMonths);
      } else {
        calculatedExpiryDate = new Date(
          bestBeforeYear,
          bestBeforeMonth - 1,
          bestBeforeDay,
        );
      }

      if (!isValid(calculatedExpiryDate)) {
        return;
      }

      setExpiryDate(calculatedExpiryDate);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      calculatedExpiryDate.setHours(0, 0, 0, 0);

      const expired =
        isPast(calculatedExpiryDate) &&
        calculatedExpiryDate.getTime() !== today.getTime();
      setIsExpired(expired);

      const daysRemaining = differenceInDays(calculatedExpiryDate, today);
      const monthsRemaining = differenceInMonths(calculatedExpiryDate, today);

      setRemainingDays(daysRemaining);
      setRemainingMonths(monthsRemaining);
      setIsExpiringSoon(!expired && daysRemaining <= 30 && daysRemaining >= 0);
    } catch (error) {
      console.error("Error calculating expiry date:", error);
    }
  }, [
    mfgYear,
    mfgMonth,
    mfgDay,
    bestBeforeType,
    bestBeforeMonths,
    bestBeforeYear,
    bestBeforeMonth,
    bestBeforeDay,
  ]);

  // Handle barcode scan
  const handleBarcodeScan = async (barcode) => {
    setIsLoadingProduct(true);
    setScanError(null);
    setProductInfo(null);
    setNoExpiryFound(false);

    try {
      const response = await fetch(`/api/lookup-product?barcode=${barcode}`);

      if (!response.ok) {
        throw new Error("Failed to lookup product");
      }

      const data = await response.json();

      if (data.success && data.product.found) {
        setProductInfo(data.product);

        // Auto-fill expiry date if available
        if (data.product.expiryDate) {
          try {
            const expiryDateParsed = parse(
              data.product.expiryDate,
              "yyyy-MM-dd",
              new Date(),
            );
            if (isValid(expiryDateParsed)) {
              setBestBeforeType("date");
              setBestBeforeYear(expiryDateParsed.getFullYear());
              setBestBeforeMonth(expiryDateParsed.getMonth() + 1);
              setBestBeforeDay(expiryDateParsed.getDate());

              // Set manufacturing date to today as fallback
              setMfgYear(currentDate.getFullYear());
              setMfgMonth(currentDate.getMonth() + 1);
              setMfgDay(currentDate.getDate());
            }
          } catch (err) {
            console.error("Error parsing expiry date:", err);
          }
        } else {
          // No expiry date found
          setNoExpiryFound(true);
        }
      } else {
        setScanError(
          "Product not found in database. Please enter details manually.",
        );
      }
    } catch (error) {
      console.error("Error looking up product:", error);
      setScanError("Failed to lookup product. Please try again.");
    } finally {
      setIsLoadingProduct(false);
    }
  };

  const handleSaveProduct = async () => {
    if (!expiryDate) {
      alert("Please calculate expiry date first");
      return;
    }

    setIsSaving(true);
    try {
      const manufacturingDate = new Date(mfgYear, mfgMonth - 1, mfgDay);
      const productData = {
        name: productInfo?.name || "Product",
        brand: productInfo?.brand || null,
        barcode: productInfo?.barcode || null,
        category: selectedCategory,
        manufacturing_date: manufacturingDate.toISOString().split("T")[0],
        expiry_date: expiryDate.toISOString().split("T")[0],
        image_url: productInfo?.imageUrl || null,
      };

      const response = await fetch("/api/products", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(productData),
      });

      if (!response.ok) {
        throw new Error("Failed to save product");
      }

      setSaveSuccess(true);
      setTimeout(() => {
        setShowSaveModal(false);
        setSaveSuccess(false);
      }, 1500);
    } catch (error) {
      console.error("Error saving product:", error);
      alert("Failed to save product. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 md:px-6 lg:px-8">
      <style jsx global>{`
        .font-barlow {
          font-family: 'Barlow', sans-serif;
        }
        
        .font-inter {
          font-family: 'Inter', sans-serif;
        }
        
        .gradient-royal-indigo {
          background: linear-gradient(135deg, #0054B5 0%, #4A46C9 100%);
        }
        
        .gradient-success {
          background: linear-gradient(135deg, #10B981 0%, #059669 100%);
        }
        
        .gradient-warning {
          background: linear-gradient(135deg, #F59E0B 0%, #D97706 100%);
        }
        
        .gradient-danger {
          background: linear-gradient(135deg, #EF4444 0%, #DC2626 100%);
        }
      `}</style>

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <div className="w-10 h-10 gradient-royal-indigo rounded-3xl flex items-center justify-center">
              <Calendar size={20} className="text-white" />
            </div>
            <h1 className="font-barlow text-3xl md:text-4xl font-semibold text-gray-800 dark:text-white">
              Expire Date Calculator
            </h1>
          </div>
          <p className="font-inter text-gray-600 dark:text-gray-400 text-sm md:text-base">
            Calculate product expiry dates and remaining shelf life
          </p>

          {/* Link to Products Page */}
          <a
            href="/products"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-2xl font-inter text-sm font-medium hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all"
          >
            <Package size={16} />
            View My Products
          </a>
        </div>

        {/* Barcode Scanner Button */}
        <div className="mb-6">
          <button
            onClick={() => setIsScannerOpen(true)}
            disabled={isLoadingProduct}
            className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-3xl font-inter font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoadingProduct ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>Looking up product...</span>
              </>
            ) : (
              <>
                <Camera size={20} />
                <span>Scan Barcode</span>
              </>
            )}
          </button>
        </div>

        {/* Product Info Display */}
        {productInfo && (
          <div className="mb-6 bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-200 dark:border-blue-800 rounded-3xl p-6">
            <div className="flex items-start gap-4">
              {productInfo.imageUrl && (
                <img
                  src={productInfo.imageUrl}
                  alt={productInfo.name}
                  className="w-20 h-20 rounded-2xl object-cover"
                />
              )}
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Info
                    size={16}
                    className="text-blue-600 dark:text-blue-400"
                  />
                  <h3 className="font-barlow text-lg font-semibold text-gray-800 dark:text-white">
                    Product Found
                  </h3>
                </div>
                <p className="font-inter text-sm text-gray-800 dark:text-gray-200 font-medium">
                  {productInfo.name}
                </p>
                {productInfo.brand && (
                  <p className="font-inter text-xs text-gray-600 dark:text-gray-400 mt-1">
                    Brand: {productInfo.brand}
                  </p>
                )}
                <p className="font-inter text-xs text-gray-500 dark:text-gray-500 mt-1">
                  Barcode: {productInfo.barcode}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* No Expiry Date Found Message */}
        {noExpiryFound && (
          <div className="mb-6 bg-orange-50 dark:bg-orange-900/20 border-2 border-orange-200 dark:border-orange-800 rounded-3xl p-6">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={20}
                className="text-orange-600 dark:text-orange-400 mt-0.5"
              />
              <div>
                <h3 className="font-barlow text-base font-semibold text-orange-800 dark:text-orange-200 mb-1">
                  No Expiry Date Found
                </h3>
                <p className="font-inter text-sm text-orange-700 dark:text-orange-300">
                  Please enter the manufacturing date and best before date
                  manually below.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Scan Error */}
        {scanError && (
          <div className="mb-6 bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800 rounded-3xl p-4">
            <p className="font-inter text-sm text-yellow-800 dark:text-yellow-200 text-center">
              {scanError}
            </p>
          </div>
        )}

        <div className="space-y-6">
          {/* Manufacturing Date Input */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                <Calendar
                  size={16}
                  className="text-blue-600 dark:text-blue-400"
                />
              </div>
              <h2 className="font-barlow text-xl font-semibold text-gray-800 dark:text-white">
                Manufacturing Date
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                  Month
                </label>
                <select
                  value={mfgMonth}
                  onChange={(e) => setMfgMonth(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Month</option>
                  {monthOptions.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                  Day
                </label>
                <select
                  value={mfgDay}
                  onChange={(e) => setMfgDay(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Day</option>
                  {dayOptions.map((day) => (
                    <option key={day} value={day}>
                      {day}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                  Year
                </label>
                <select
                  value={mfgYear}
                  onChange={(e) => setMfgYear(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Select Year</option>
                  {yearOptions.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Best Before Input */}
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                <Clock
                  size={16}
                  className="text-purple-600 dark:text-purple-400"
                />
              </div>
              <h2 className="font-barlow text-xl font-semibold text-gray-800 dark:text-white">
                Best Before
              </h2>
            </div>

            {/* Toggle between months and specific date */}
            <div className="flex gap-3 mb-6">
              <button
                onClick={() => setBestBeforeType("months")}
                className={`flex-1 px-4 py-3 rounded-2xl font-inter text-sm font-medium transition-all ${
                  bestBeforeType === "months"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                Months Duration
              </button>
              <button
                onClick={() => setBestBeforeType("date")}
                className={`flex-1 px-4 py-3 rounded-2xl font-inter text-sm font-medium transition-all ${
                  bestBeforeType === "date"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
                }`}
              >
                Specific Date
              </button>
            </div>

            {bestBeforeType === "months" ? (
              <div>
                <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                  Shelf Life (Months)
                </label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  value={bestBeforeMonths}
                  onChange={(e) =>
                    setBestBeforeMonths(Number(e.target.value) || "")
                  }
                  placeholder="Enter months"
                  className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                    Month
                  </label>
                  <select
                    value={bestBeforeMonth}
                    onChange={(e) => setBestBeforeMonth(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Month</option>
                    {monthOptions.map((month) => (
                      <option key={month.value} value={month.value}>
                        {month.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                    Day
                  </label>
                  <select
                    value={bestBeforeDay}
                    onChange={(e) => setBestBeforeDay(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Day</option>
                    {dayOptions.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                    Year
                  </label>
                  <select
                    value={bestBeforeYear}
                    onChange={(e) => setBestBeforeYear(Number(e.target.value))}
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Year</option>
                    {yearOptions.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Results Section - with Save Button */}
          {expiryDate && (
            <div
              className={`rounded-3xl p-6 md:p-8 ${
                isExpired
                  ? "bg-red-50 dark:bg-red-900/20 border-2 border-red-200 dark:border-red-800"
                  : isExpiringSoon
                    ? "bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-200 dark:border-yellow-800"
                    : "bg-green-50 dark:bg-green-900/20 border-2 border-green-200 dark:border-green-800"
              }`}
            >
              <div className="flex items-center gap-3 mb-6">
                {isExpired ? (
                  <div className="w-10 h-10 bg-red-500 rounded-full flex items-center justify-center">
                    <AlertCircle size={20} className="text-white" />
                  </div>
                ) : (
                  <div
                    className={`w-10 h-10 ${isExpiringSoon ? "bg-yellow-500" : "bg-green-500"} rounded-full flex items-center justify-center`}
                  >
                    <CheckCircle size={20} className="text-white" />
                  </div>
                )}
                <h2 className="font-barlow text-2xl font-semibold text-gray-800 dark:text-white">
                  {isExpired
                    ? "Product Expired"
                    : isExpiringSoon
                      ? "Expiring Soon"
                      : "Product Valid"}
                </h2>
              </div>

              <div className="space-y-4">
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5">
                  <div className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-1">
                    Expiry Date
                  </div>
                  <div className="font-barlow text-2xl md:text-3xl font-semibold text-gray-800 dark:text-white">
                    {format(expiryDate, "MMMM dd, yyyy")}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-5">
                    <div className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {isExpired ? "Expired" : "Remaining Time"}
                    </div>
                    <div className="font-barlow text-xl md:text-2xl font-semibold text-gray-800 dark:text-white">
                      {isExpired
                        ? `${Math.abs(remainingMonths)} months ago`
                        : remainingMonths === 0
                          ? `${remainingDays} days`
                          : `${remainingMonths} months`}
                    </div>
                  </div>

                  <div className="bg-white dark:bg-gray-800 rounded-2xl p-5">
                    <div className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-1">
                      {isExpired ? "Days Since Expiry" : "Days Remaining"}
                    </div>
                    <div className="font-barlow text-xl md:text-2xl font-semibold text-gray-800 dark:text-white">
                      {isExpired ? Math.abs(remainingDays) : remainingDays} days
                    </div>
                  </div>
                </div>

                {isExpired && (
                  <div className="bg-red-100 dark:bg-red-900/40 rounded-2xl p-4">
                    <p className="font-inter text-sm text-red-800 dark:text-red-200 text-center">
                      ⚠️ This product has expired and should not be used
                    </p>
                  </div>
                )}

                {isExpiringSoon && !isExpired && (
                  <div className="bg-yellow-100 dark:bg-yellow-900/40 rounded-2xl p-4">
                    <p className="font-inter text-sm text-yellow-800 dark:text-yellow-200 text-center">
                      ⚡ This product will expire soon. Use it within the next
                      30 days
                    </p>
                  </div>
                )}
              </div>

              {/* Save Product Button */}
              <div className="mt-6">
                <button
                  onClick={() => setShowSaveModal(true)}
                  className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-3xl font-inter font-medium transition-all"
                >
                  <Save size={20} />
                  <span>Save Product</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Barcode Scanner Modal */}
        <BarcodeScanner
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScan={handleBarcodeScan}
        />

        {/* Save Product Modal */}
        {showSaveModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-gray-800 rounded-3xl p-8 max-w-md w-full">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-barlow text-2xl font-semibold text-gray-800 dark:text-white">
                  Save Product
                </h2>
                <button
                  onClick={() => setShowSaveModal(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  <X size={24} />
                </button>
              </div>

              {saveSuccess ? (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} className="text-white" />
                  </div>
                  <p className="font-inter text-lg text-gray-800 dark:text-white font-medium">
                    Product saved successfully!
                  </p>
                </div>
              ) : (
                <>
                  <div className="mb-6">
                    <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-3 block">
                      Select Category
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      {CATEGORIES.map((category) => {
                        const Icon = category.icon;
                        return (
                          <button
                            key={category.value}
                            onClick={() => setSelectedCategory(category.value)}
                            className={`flex flex-col items-center gap-2 p-4 rounded-2xl font-inter text-sm font-medium transition-all ${
                              selectedCategory === category.value
                                ? "bg-blue-600 text-white"
                                : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
                            }`}
                          >
                            <Icon size={24} />
                            <span>{category.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setShowSaveModal(false)}
                      className="flex-1 px-6 py-3 bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-2xl font-inter font-medium hover:bg-gray-300 dark:hover:bg-gray-600 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSaveProduct}
                      disabled={isSaving}
                      className="flex-1 flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-2xl font-inter font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 size={20} className="animate-spin" />
                          <span>Saving...</span>
                        </>
                      ) : (
                        <>
                          <Save size={20} />
                          <span>Save</span>
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
