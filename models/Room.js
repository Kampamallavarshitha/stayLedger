
const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
    {
        roomNumber: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        sharingType: {
            type: Number,
            required: true,
            enum: [2, 4, 6]
        },

        totalBeds: {
            type: Number,
            required: true,
            min: 1
        },

        occupiedBeds: {
            type: Number,
            default: 0,
            min: 0
        },

        availableBeds: {
            type: Number,
            required: true,
            default: 0,
            min: 0
        },

        monthlyRent: {
            type: Number,
            required: true,
            min: 1
        },

        status: {
            type: String,
            enum: ["available", "full"],
            default: "available"
        }
    },
    {
        timestamps: true
    }
);

// Calculate availability BEFORE validation
roomSchema.pre("validate", function () {

    this.availableBeds = Math.max(
        0,
        this.totalBeds - this.occupiedBeds
    );

    this.status = this.availableBeds > 0
        ? "available"
        : "full";
});

module.exports = mongoose.model("Room", roomSchema);
