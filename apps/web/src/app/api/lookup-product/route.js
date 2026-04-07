export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const barcode = searchParams.get("barcode");

    if (!barcode) {
      return Response.json({ error: "Barcode is required" }, { status: 400 });
    }

    // Use Open Food Facts API v2 to lookup product
    let productData = null;
    try {
      const foodFactsResponse = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${barcode}.json`,
        {
          headers: {
            "User-Agent": "ExpireDateCalculator/1.0",
          },
        },
      );

      if (foodFactsResponse.ok) {
        const foodFactsData = await foodFactsResponse.json();

        if (foodFactsData.status === 1 && foodFactsData.product) {
          const product = foodFactsData.product;

          // Try to extract expiry/best before date from various fields
          let expiryDate = null;

          // Check expiration_date field
          if (product.expiration_date) {
            expiryDate = parseExpiryDate(product.expiration_date);
          }

          // Check best_before_date field
          if (!expiryDate && product.best_before_date) {
            expiryDate = parseExpiryDate(product.best_before_date);
          }

          productData = {
            name:
              product.product_name ||
              product.product_name_en ||
              "Unknown Product",
            brand: product.brands || null,
            barcode: barcode,
            expiryDate: expiryDate,
            imageUrl: product.image_url || product.image_front_url || null,
            found: true,
          };
        }
      }
    } catch (err) {
      console.error("Error fetching from Open Food Facts:", err);
    }

    // If product found in Open Food Facts
    if (productData) {
      return Response.json({
        success: true,
        product: productData,
      });
    }

    // Return not found if product not in database
    return Response.json({
      success: true,
      product: {
        barcode: barcode,
        found: false,
      },
    });
  } catch (error) {
    console.error("Error in product lookup:", error);
    return Response.json(
      { error: "Failed to lookup product", details: error.message },
      { status: 500 },
    );
  }
}

// Helper function to parse various date formats and return YYYY-MM-DD
function parseExpiryDate(dateString) {
  if (!dateString || typeof dateString !== "string") return null;

  try {
    // Remove any extra whitespace
    const cleaned = dateString.trim();

    // Try ISO format (YYYY-MM-DD)
    const isoMatch = cleaned.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }

    // Try DD/MM/YYYY format
    const ddmmyyyyMatch = cleaned.match(/(\d{2})\/(\d{2})\/(\d{4})/);
    if (ddmmyyyyMatch) {
      const day = ddmmyyyyMatch[1];
      const month = ddmmyyyyMatch[2];
      const year = ddmmyyyyMatch[3];
      return `${year}-${month}-${day}`;
    }

    // Try DDMMYYYY format (no separators)
    const ddmmyyyyNoSepMatch = cleaned.match(/^(\d{2})(\d{2})(\d{4})$/);
    if (ddmmyyyyNoSepMatch) {
      const day = ddmmyyyyNoSepMatch[1];
      const month = ddmmyyyyNoSepMatch[2];
      const year = ddmmyyyyNoSepMatch[3];
      return `${year}-${month}-${day}`;
    }

    // Try YYYYMMDD format (no separators)
    const yyyymmddNoSepMatch = cleaned.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (yyyymmddNoSepMatch) {
      return `${yyyymmddNoSepMatch[1]}-${yyyymmddNoSepMatch[2]}-${yyyymmddNoSepMatch[3]}`;
    }

    // Try DD-MM-YYYY format
    const ddmmyyyyDashMatch = cleaned.match(/(\d{2})-(\d{2})-(\d{4})/);
    if (ddmmyyyyDashMatch) {
      const day = ddmmyyyyDashMatch[1];
      const month = ddmmyyyyDashMatch[2];
      const year = ddmmyyyyDashMatch[3];
      return `${year}-${month}-${day}`;
    }

    return null;
  } catch (error) {
    console.error("Error parsing expiry date:", error);
    return null;
  }
}
