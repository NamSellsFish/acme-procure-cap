/**
 * Legacy unmigrated mock fixture for supplierTable unit tests.
 * Retained as a pre-modernization reference fixture; do not import in TypeScript controllers.
 */
const legacySupplierTableMock = {
  tableId: "supplierTable",
  getSelectedItem: function () {
    return {
      getBindingContext: function () {
        return {
          getProperty: function (key) {
            if (key === "name") {
              return "Nordic Precision GmbH";
            }
            return null;
          }
        };
      }
    };
  }
};

if (typeof module !== "undefined" && module.exports) {
  module.exports = legacySupplierTableMock;
}
