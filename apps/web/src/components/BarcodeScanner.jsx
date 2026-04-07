"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, X, Loader2, Keyboard } from "lucide-react";

export default function BarcodeScanner({ isOpen, onClose, onScan }) {
  const scannerRef = useRef(null);
  const html5QrCodeRef = useRef(null);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null);
  const [mode, setMode] = useState("camera"); // 'camera' or 'manual'
  const [manualBarcode, setManualBarcode] = useState("");

  useEffect(() => {
    if (!isOpen || mode !== "camera") return;

    // Load the html5-qrcode library
    const script = document.createElement("script");
    script.src = "https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js";
    script.async = true;

    script.onload = () => {
      startScanner();
    };

    script.onerror = () => {
      setError("Failed to load barcode scanner. Please try again.");
    };

    document.body.appendChild(script);

    return () => {
      stopScanner();
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, [isOpen, mode]);

  const startScanner = async () => {
    try {
      setIsScanning(true);
      setError(null);

      if (!window.Html5Qrcode) {
        setError("Scanner not ready. Please try again.");
        return;
      }

      const html5QrCode = new window.Html5Qrcode("barcode-reader");
      html5QrCodeRef.current = html5QrCode;

      const config = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        formatsToSupport: [
          window.Html5QrcodeSupportedFormats.EAN_13,
          window.Html5QrcodeSupportedFormats.EAN_8,
          window.Html5QrcodeSupportedFormats.UPC_A,
          window.Html5QrcodeSupportedFormats.UPC_E,
          window.Html5QrcodeSupportedFormats.CODE_128,
          window.Html5QrcodeSupportedFormats.CODE_39,
          window.Html5QrcodeSupportedFormats.QR_CODE,
        ],
      };

      await html5QrCode.start(
        { facingMode: "environment" },
        config,
        (decodedText, decodedResult) => {
          console.log("Barcode scanned:", decodedText);
          onScan(decodedText);
          stopScanner();
          onClose();
        },
        (errorMessage) => {
          // Scanning error - can be ignored as it happens continuously
        },
      );
    } catch (err) {
      console.error("Error starting scanner:", err);
      setError("Unable to access camera. Please check permissions.");
      setIsScanning(false);
    }
  };

  const stopScanner = async () => {
    try {
      if (html5QrCodeRef.current) {
        const isRunning = html5QrCodeRef.current.getState() === 2; // SCANNING state
        if (isRunning) {
          await html5QrCodeRef.current.stop();
        }
        html5QrCodeRef.current.clear();
        html5QrCodeRef.current = null;
      }
      setIsScanning(false);
    } catch (err) {
      console.error("Error stopping scanner:", err);
    }
  };

  const handleClose = () => {
    stopScanner();
    setManualBarcode("");
    setError(null);
    onClose();
  };

  const handleModeChange = (newMode) => {
    if (newMode === "manual") {
      stopScanner();
    }
    setMode(newMode);
    setError(null);
    setManualBarcode("");
  };

  const handleManualSubmit = () => {
    const trimmedBarcode = manualBarcode.trim();

    if (!trimmedBarcode) {
      setError("Please enter a barcode number");
      return;
    }

    // Validate that it's only numbers and reasonable length
    if (!/^\d+$/.test(trimmedBarcode)) {
      setError("Barcode should contain only numbers");
      return;
    }

    if (trimmedBarcode.length < 8 || trimmedBarcode.length > 14) {
      setError("Barcode should be between 8 and 14 digits");
      return;
    }

    onScan(trimmedBarcode);
    handleClose();
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleManualSubmit();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">
      <div className="relative w-full max-w-lg mx-4">
        <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 md:p-8">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                {mode === "camera" ? (
                  <Camera
                    size={16}
                    className="text-blue-600 dark:text-blue-400"
                  />
                ) : (
                  <Keyboard
                    size={16}
                    className="text-blue-600 dark:text-blue-400"
                  />
                )}
              </div>
              <h2 className="font-barlow text-xl font-semibold text-gray-800 dark:text-white">
                {mode === "camera" ? "Scan Barcode" : "Enter Barcode"}
              </h2>
            </div>
            <button
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <X size={20} className="text-gray-600 dark:text-gray-400" />
            </button>
          </div>

          {/* Mode Toggle */}
          <div className="flex gap-3 mb-6">
            <button
              onClick={() => handleModeChange("camera")}
              className={`flex-1 px-4 py-3 rounded-2xl font-inter text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                mode === "camera"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <Camera size={16} />
              <span>Camera</span>
            </button>
            <button
              onClick={() => handleModeChange("manual")}
              className={`flex-1 px-4 py-3 rounded-2xl font-inter text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                mode === "manual"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-600"
              }`}
            >
              <Keyboard size={16} />
              <span>Manual</span>
            </button>
          </div>

          {/* Camera Scanner Mode */}
          {mode === "camera" && (
            <>
              {/* Scanner Area */}
              <div className="mb-4">
                <div
                  id="barcode-reader"
                  ref={scannerRef}
                  className="w-full rounded-2xl overflow-hidden"
                />
              </div>

              {/* Instructions */}
              {!error && (
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4">
                  <p className="font-inter text-sm text-blue-800 dark:text-blue-200 text-center">
                    📷 Position the barcode within the frame
                  </p>
                </div>
              )}

              {/* Loading State */}
              {isScanning && !error && (
                <div className="flex items-center justify-center gap-2 mt-4">
                  <Loader2 size={16} className="animate-spin text-blue-600" />
                  <p className="font-inter text-sm text-gray-600 dark:text-gray-400">
                    Initializing camera...
                  </p>
                </div>
              )}
            </>
          )}

          {/* Manual Entry Mode */}
          {mode === "manual" && (
            <>
              <div className="mb-4">
                <label className="font-inter text-sm text-gray-600 dark:text-gray-400 mb-2 block">
                  Barcode Number
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="Enter barcode (e.g., 5449000000996)"
                  className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 text-gray-800 dark:text-white font-inter text-base focus:outline-none focus:ring-2 focus:ring-blue-500"
                  autoFocus
                />
              </div>

              <button
                onClick={handleManualSubmit}
                className="w-full px-6 py-3 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white rounded-2xl font-inter font-medium transition-all"
              >
                Look Up Product
              </button>

              {/* Instructions */}
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-2xl p-4 mt-4">
                <p className="font-inter text-sm text-blue-800 dark:text-blue-200 text-center">
                  ⌨️ Type the barcode number from the product (8-14 digits)
                </p>
              </div>
            </>
          )}

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 dark:bg-red-900/20 rounded-2xl p-4 mt-4">
              <p className="font-inter text-sm text-red-800 dark:text-red-200 text-center">
                {error}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
