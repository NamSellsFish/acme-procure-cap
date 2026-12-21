using { acme.procure as db } from '../db/schema';

type SupplierRiskSummary {
  score      : Integer;
  riskBand   : String(10);
  rationale  : String(500);
  assessedAt : Timestamp;
}

service OrderService @(path: '/odata/v4/order') {
  @restrict: [{ grant: ['READ', 'evaluateSupplierRisk'], to: 'ProcurementViewer' }]
  entity Suppliers as projection on db.Suppliers actions {
    @requires: 'ProcurementViewer'
    function evaluateSupplierRisk() returns SupplierRiskSummary;
  };

  entity PurchaseOrders as projection on db.PurchaseOrders actions {
    action approveOrder(comment : String) returns PurchaseOrders;
  };

  entity ApprovalHistory as projection on db.ApprovalHistory;
}