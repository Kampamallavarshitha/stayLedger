
const express = require("express");
const router = express.Router();

const mongoose = require("mongoose");
const Tenant = require("../models/Tenant");
const Room = require("../models/Room");

// QR TENANT REGISTRATION
router.post("/register", async (req, res) => {
    let reservedRoomId = null;

    try {
        const {
            name,
            phone,
            email,
            profession,
            referralCode,
            roomId
        } = req.body;

        if (
            !name?.trim() ||
            !/^[0-9]{10}$/.test(phone || "") ||
            !email?.trim() ||
            !["Student", "Working Professional", "Other"].includes(profession) ||
            !mongoose.isValidObjectId(roomId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid registration details."
            });
        }

        const room = await Room.findOneAndUpdate(
            {
                _id: roomId,
                availableBeds: { $gt: 0 },
                status: "available"
            },
            {
                $inc: {
                    occupiedBeds: 1,
                    availableBeds: -1
                }
            },
            {
                new: true,
                runValidators: true
            }
        );

        if (!room) {
            return res.status(409).json({
                success: false,
                message: "This room is no longer available."
            });
        }

        reservedRoomId = room._id;

        if (room.availableBeds === 0) {
            await Room.updateOne(
                { _id: room._id, availableBeds: 0 },
                { $set: { status: "full" } }
            );
        }

        const rent = room.monthlyRent;

        const tenant = await Tenant.create({
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim().toLowerCase(),
            profession,
            referralCode: profession === "Student"
                ? (referralCode || "").trim()
                : "",
            roomId: room._id,
            roomNumber: room.roomNumber,
            sharingType: room.sharingType,
            monthlyRent: rent,
            discountAmount: 0,
            finalAmount: rent,
            paidAmount: 0,
            paymentStatus: "pending",
            tenantStatus: "pending",
            registrationSource: "QR",
            joiningDate: new Date()
        });

        return res.status(201).json({
            success: true,
            message: "Registration completed successfully.",
            tenant
        });

    } catch (error) {
        if (reservedRoomId) {
            await Room.findByIdAndUpdate(
                reservedRoomId,
                {
                    $inc: {
                        occupiedBeds: -1,
                        availableBeds: 1
                    },
                    $set: {
                        status: "available"
                    }
                }
            ).catch(() => null);
        }

        console.error("Registration error:", error);

        return res.status(500).json({
            success: false,
            message: "Registration failed. Please try again."
        });
    }
});

// GET ALL TENANTS
router.get("/", async (req, res) => {
    try {
        const tenants = await Tenant.find()
            .sort({ createdAt: -1 });

        res.json({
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

// UPDATE RENT PAYMENT
router.patch("/:id/payment", async (req, res) => {
    try {
        const { paidAmount } = req.body;

        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid tenant ID."
            });
        }

        const amount = Number(paidAmount);

        if (!Number.isFinite(amount) || amount < 0) {
            return res.status(400).json({
                success: false,
                message: "Enter a valid payment amount."
            });
        }

        const tenant = await Tenant.findById(req.params.id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found."
            });
        }

        const rent = Number(tenant.finalAmount);

        if (amount > rent) {
            return res.status(400).json({
                success: false,
                message: `Payment cannot exceed ₹${rent}.`
            });
        }

        tenant.paidAmount = amount;

        tenant.paymentStatus =
            amount === rent
                ? "paid"
                : amount > 0
                    ? "partial"
                    : "pending";

        await tenant.save();

        res.json({
            success: true,
            message: "Payment updated successfully.",
            tenant
        });

    } catch (error) {
        console.error("Payment update error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update payment."
        });
    }
});

// OWNER MANUAL TENANT REGISTRATION
router.post("/", async (req, res) => {
    try {
        const {
            name,
            phone,
            roomNumber,
            monthlyRent,
            joiningDate
        } = req.body;

        if (
            !name?.trim() ||
            !phone?.trim() ||
            !roomNumber?.trim() ||
            !Number.isFinite(Number(monthlyRent)) ||
            Number(monthlyRent) <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid tenant details."
            });
        }

        const tenant = await Tenant.create({
            name: name.trim(),
            phone: phone.trim(),
            email: "",
            profession: "Other",
            roomNumber: roomNumber.trim().toUpperCase(),
            monthlyRent: Number(monthlyRent),
            finalAmount: Number(monthlyRent),
            paidAmount: 0,
            paymentStatus: "pending",
            tenantStatus: "active",
            registrationSource: "Owner",
            joiningDate: joiningDate || new Date()
        });

        res.status(201).json({
            success: true,
            message: "Tenant added successfully.",
            tenant
        });

    } catch (error) {
        console.error("Manual tenant error:", error);

        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE TENANT
router.delete("/:id", async (req, res) => {
    try {
        const tenant = await Tenant.findById(req.params.id);

        if (!tenant) {
            return res.status(404).json({
                success: false,
                message: "Tenant not found."
            });
        }

        if (tenant.roomId) {
            const room = await Room.findById(tenant.roomId);

            if (room) {
                room.occupiedBeds = Math.max(
                    0,
                    room.occupiedBeds - 1
                );

                room.availableBeds = Math.min(
                    room.totalBeds,
                    room.availableBeds + 1
                );

                room.status = "available";

                await room.save();
            }
        }

        await Tenant.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: "Tenant deleted successfully."
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
