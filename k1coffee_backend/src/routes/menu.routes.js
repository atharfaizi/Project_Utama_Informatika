const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/menu.controller");

router.get("/", ctrl.getMenus);
router.post("/", ctrl.createMenu);
router.put("/:id", ctrl.updateMenu);
router.delete("/:id", ctrl.deleteMenu);

// toggle ready/sold
router.patch("/:id/availability", ctrl.setAvailability);

module.exports = router;
