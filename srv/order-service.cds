using { acme.procure as db } from '../db/schema';

service OrderService @(path: '/odata/v4/order') {
  entity Suppliers as projection on db.Suppliers;

  entity PurchaseOrders as projection on db.PurchaseOrders actions {
    action approveOrder(comment : String) returns PurchaseOrders;
  };

  entity ApprovalHistory as projection on db.ApprovalHistory;
}
