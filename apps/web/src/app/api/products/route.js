import sql from "@/app/api/utils/sql";

// In-memory storage for local development (when no DATABASE_URL is set)
// Use globalThis to share state across modules
if (!globalThis.__inMemoryProducts) {
  globalThis.__inMemoryProducts = [];
}
if (!globalThis.__nextProductId) {
  globalThis.__nextProductId = 1;
}

const useInMemory = !process.env.DATABASE_URL;

// Create a new product
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      name,
      brand,
      barcode,
      category,
      manufacturing_date,
      expiry_date,
      image_url,
    } = body;

    // Validate required fields
    if (!name || !category || !manufacturing_date || !expiry_date) {
      return Response.json(
        {
          error:
            "Missing required fields: name, category, manufacturing_date, expiry_date",
        },
        { status: 400 },
      );
    }

    if (useInMemory) {
      // Use in-memory storage for local development
      const newProduct = {
        id: globalThis.__nextProductId++,
        name,
        brand: brand || null,
        barcode: barcode || null,
        category,
        manufacturing_date,
        expiry_date,
        image_url: image_url || null,
        is_consumed: false,
        created_at: new Date().toISOString(),
      };
      globalThis.__inMemoryProducts.push(newProduct);
      
      return Response.json({
        success: true,
        product: newProduct,
      });
    }

    // Insert product into database
    const result = await sql`
      INSERT INTO products (name, brand, barcode, category, manufacturing_date, expiry_date, image_url)
      VALUES (${name}, ${brand || null}, ${barcode || null}, ${category}, ${manufacturing_date}, ${expiry_date}, ${image_url || null})
      RETURNING *
    `;

    return Response.json({
      success: true,
      product: result[0],
    });
  } catch (error) {
    console.error("Error creating product:", error);
    return Response.json(
      { error: "Failed to create product", details: error.message },
      { status: 500 },
    );
  }
}

// Get all products
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const includeConsumed = searchParams.get("includeConsumed") === "true";

    let products;

    if (useInMemory) {
      // Use in-memory storage for local development
      products = globalThis.__inMemoryProducts.filter(p => {
        const categoryMatch = !category || category === "all" || p.category === category;
        const consumedMatch = includeConsumed || !p.is_consumed;
        return categoryMatch && consumedMatch;
      });
      // Sort by expiry date
      products.sort((a, b) => new Date(a.expiry_date) - new Date(b.expiry_date));
      
      return Response.json({
        success: true,
        products,
      });
    }

    if (category && category !== "all") {
      if (includeConsumed) {
        products = await sql`
          SELECT * FROM products 
          WHERE category = ${category}
          ORDER BY expiry_date ASC
        `;
      } else {
        products = await sql`
          SELECT * FROM products 
          WHERE category = ${category} AND is_consumed = false
          ORDER BY expiry_date ASC
        `;
      }
    } else {
      if (includeConsumed) {
        products = await sql`
          SELECT * FROM products 
          ORDER BY expiry_date ASC
        `;
      } else {
        products = await sql`
          SELECT * FROM products 
          WHERE is_consumed = false
          ORDER BY expiry_date ASC
        `;
      }
    }

    return Response.json({
      success: true,
      products,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return Response.json(
      { error: "Failed to fetch products", details: error.message },
      { status: 500 },
    );
  }
}
