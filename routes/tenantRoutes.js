
const express = require("express");
const router = express.Router();

const Tenant = require("../models/Tenant");

// ADD TENANT
router.post("/", async (req, res) => {
    try {
        const {
            name,
            phone,
            roomNumber,
            monthlyRent,
            joiningDate
        } = req.body;

        if (!name || !phone || !roomNumber ||
            monthlyRent === undefined || !joiningDate) {
            return res.status(400).json({
                success: false,
                message: "Please provide all tenant details."
            });
        }

        const tenant = await Tenant.create({
            name,
            phone,
            roomNumber,
            monthlyRent,
            joiningDate
        });

        res.status(201).json({
            success: true,
            message: "Tenant added successfully!",
            tenant
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// GET ALL TENANTS
router.get("/", async (req, res) => {
    try {
        const tenants = await Tenant.find().sort({
            createdAt: -1
        });

        res.status(200).json({
            success: true,
            tenants
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});


// DELETE TENANT
router.delete("/:id", async (req, res) => {
    try {
        const tenant = await Tenant.findByIdAndDelete(
            req.params.id
        );

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found."
            });
        }

        res.json({
            success: true,
            message: "Tenant deleted successfully!"
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
