
const express = require("express");
const router = express.Router();

const Room = require("../models/Room");

// GET ALL ROOMS
router.get("/", async (req, res) => {
    try {
        const rooms = await Room.find().sort({
            roomNumber: 1
        });

        res.json({
            success: true,
            rooms
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET ONLY AVAILABLE ROOMS
// Keep this route before /:id
router.get("/available", async (req, res) => {
    try {
        const rooms = await Room.find({
            availableBeds: { $gt: 0 },
            status: "available"
        }).sort({
            roomNumber: 1
        });

        res.json({
            success: true,
            rooms
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// ADD NEW ROOM
router.post("/", async (req, res) => {
    try {
        const {
            roomNumber,
            sharingType,
            monthlyRent
        } = req.body;

        const sharing = Number(sharingType);
        const rent = Number(monthlyRent);

        if (
            !roomNumber ||
            ![2, 4, 6].includes(sharing) ||
            !Number.isFinite(rent) ||
            rent <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide valid room details."
            });
        }

        const existingRoom = await Room.findOne({
            roomNumber: roomNumber.trim()
        });

        if (existingRoom) {
            return res.status(409).json({
                success: false,
                message: "Room number already exists."
            });
        }

        const room = await Room.create({
            roomNumber: roomNumber.trim(),
            sharingType: sharing,
            totalBeds: sharing,
            occupiedBeds: 0,
            monthlyRent: rent
        });

        res.status(201).json({
            success: true,
            message: "Room added successfully.",
            room
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

// GET ROOM BY ID
router.get("/:id", async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        res.json({
            success: true,
            room
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: "Invalid room ID."
        });
    }
});

// UPDATE ROOM CONFIGURATION
router.put("/:id", async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        const sharing = Number(req.body.sharingType);
        const rent = Number(req.body.monthlyRent);

        if (
            ![2, 4, 6].includes(sharing) ||
            !Number.isFinite(rent) ||
            rent <= 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid sharing type or monthly rent."
            });
        }

        if (room.occupiedBeds > sharing) {
            return res.status(400).json({
                success: false,
                message: "Cannot reduce room capacity below its current occupancy."
            });
        }

        room.sharingType = sharing;
        room.totalBeds = sharing;
        room.monthlyRent = rent;

        await room.save();

        res.json({
            success: true,
            message: "Room updated successfully.",
            room
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

// DELETE ROOM
router.delete("/:id", async (req, res) => {
    try {
        const room = await Room.findById(req.params.id);

        if (!room) {
            return res.status(404).json({
                success: false,
                message: "Room not found."
            });
        }

        if (room.occupiedBeds > 0) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete a room with occupants."
            });
        }

        await Room.findByIdAndDelete(req.params.id);

        res.json({
            success: true,
            message: "Room deleted successfully."
        });

    } catch (error) {
        res.status(400).json({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
