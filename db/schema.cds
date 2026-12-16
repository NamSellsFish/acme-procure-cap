namespace acme.procure;

using { cuid, managed } from '@sap/cds/common';

entity Suppliers : cuid, managed {
  name    : String(120);
  country : String(3);
  rating  : Decimal(3,2);
  status  : String(20) default 'ACTIVE';
  orders  : Association to many PurchaseOrders on orders.supplier = $self;
}

entity PurchaseOrders : cuid, managed {
  orderNumber : String(32);
  supplier    : Association to Suppliers;
  totalAmount : Decimal(15,2);
  currency    : String(3) default 'EUR';
  status      : String(20) default 'PENDING';
  approvedBy  : String(80);
  approvedAt  : Timestamp;
  approvals   : Composition of many ApprovalHistory on approvals.order = $self;
}

entity ApprovalHistory : cuid, managed {
  order     : Association to PurchaseOrders;
  approver  : String(80);
  decision  : String(20);
  comment   : String(500);
  decidedAt : Timestamp;
}
