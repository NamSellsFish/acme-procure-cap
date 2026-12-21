import cds from "@sap/cds";

const test = cds.test(__dirname + "/..");

describe("OrderService", () => {
  it("lists seeded suppliers via OData V4", async () => {
    const response = await test.GET("/odata/v4/order/Suppliers", {
      auth: { username: "alice", password: "" }
    });
    expect(response.status).toBe(200);
    expect(response.data.value).toHaveLength(3);
  });

  it("approves an order within the auto-approval threshold and records ApprovalHistory", async () => {
    const orderId = "22222222-2222-4222-8222-222222222201";
    const approveRes = await test.POST(
      `/odata/v4/order/PurchaseOrders(${orderId})/OrderService.approveOrder`,
      { comment: "Quarterly restock approved" }
    );

    expect(approveRes.status).toBe(200);
    expect(approveRes.data.status).toBe("APPROVED");

    const historyRes = await test.GET(
      `/odata/v4/order/ApprovalHistory?$filter=order_ID eq ${orderId}`
    );
    expect(historyRes.status).toBe(200);
    expect(historyRes.data.value.length).toBeGreaterThanOrEqual(1);
    expect(historyRes.data.value[0].decision).toBe("APPROVED");
  });

  it("rejects approving an order that exceeds the EUR auto-approval ceiling", async () => {
    const overLimitOrderId = "22222222-2222-4222-8222-222222222202";
    await expect(
      test.POST(
        `/odata/v4/order/PurchaseOrders(${overLimitOrderId})/OrderService.approveOrder`,
        { comment: "Attempt above ceiling" }
      )
    ).rejects.toMatchObject({
      response: {
        status: 400
      }
    });
  });
});
