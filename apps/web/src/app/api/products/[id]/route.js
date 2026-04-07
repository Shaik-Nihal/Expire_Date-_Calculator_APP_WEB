import sql from "@/app/api/utils/sql";

// Reference to the in-memory products from the parent route
// We need to import this differently for in-memory mode
const useInMemory = !process.env.DATABASE_URL;

// In-memory storage (shared reference - will be synced via module)
let inMemoryProducts = globalThis.__inMemoryProducts || [];
globalThis.__inMemoryProducts = inMemoryProducts;

// Update a product
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const body = await request.json();

    if (useInMemory) {
      // Use in-memory storage for local development
      inMemoryProducts = globalThis.__inMemoryProducts || [];
      const productIndex = inMemoryProducts.findIndex(p => p.id === parseInt(id));
      
      if (productIndex === -1) {
        return Response.json({ error: "Product not found" }, { status: 404 });
      }

      // Update fields
      if (body.hasOwnProperty("is_consumed")) {
        inMemoryProducts[productIndex].is_consumed = body.is_consumed;
      }
      if (body.hasOwnProperty("category")) {
        inMemoryProducts[productIndex].category = body.category;
      }
      if (body.hasOwnProperty("name")) {
        inMemoryProducts[productIndex].name = body.name;
      }

      globalThis.__inMemoryProducts = inMemoryProducts;

      return Response.json({
        success: true,
        product: inMemoryProducts[productIndex],
      });
    }

    // Build dynamic update query
    const updates = [];
    const values = [];
    let paramCount = 1;

    if (body.hasOwnProperty("is_consumed")) {
      updates.push(`is_consumed = $${paramCount}`);
      values.push(body.is_consumed);
      paramCount++;
    }

    if (body.hasOwnProperty("category")) {
      updates.push(`category = $${paramCount}`);
      values.push(body.category);
      paramCount++;
    }

    if (body.hasOwnProperty("name")) {
      updates.push(`name = $${paramCount}`);
      values.push(body.name);
      paramCount++;
    }

    if (updates.length === 0) {
      return Response.json({ error: "No fields to update" }, { status: 400 });
    }

    values.push(id);
    const query = `UPDATE products SET ${updates.join(", ")} WHERE id = $${paramCount} RETURNING *`;

    const result = await sql(query, values);

    if (result.length === 0) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      product: result[0],
    });
  } catch (error) {
    console.error("Error updating product:", error);
    return Response.json(
      { error: "Failed to update product", details: error.message },
      { status: 500 },
    );
  }
}

// Delete a product
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;

    if (useInMemory) {
      // Use in-memory storage for local development
      inMemoryProducts = globalThis.__inMemoryProducts || [];
      const productIndex = inMemoryProducts.findIndex(p => p.id === parseInt(id));
      
      if (productIndex === -1) {
        return Response.json({ error: "Product not found" }, { status: 404 });
      }

      inMemoryProducts.splice(productIndex, 1);
      globalThis.__inMemoryProducts = inMemoryProducts;

      return Response.json({
        success: true,
        message: "Product deleted successfully",
      });
    }

    const result = await sql`
      DELETE FROM products 
      WHERE id = ${id}
      RETURNING *
    `;

    if (result.length === 0) {
      return Response.json({ error: "Product not found" }, { status: 404 });
    }

    return Response.json({
      success: true,
      message: "Product deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting product:", error);
    return Response.json(
      { error: "Failed to delete product", details: error.message },
      { status: 500 },
    );
  }
}
