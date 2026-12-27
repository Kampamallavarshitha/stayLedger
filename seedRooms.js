
require("dotenv").config();

const mongoose = require("mongoose");
const Room = require("./models/Room");

const rooms = [];

// 5 rooms - 2 Sharing - ₹8,000 per person
for (let number = 101; number <= 105; number++) {
    rooms.push({
        roomNumber: String(number),
        sharingType: 2,
        totalBeds: 2,
        monthlyRent: 8000
    });
}

// 4 rooms - 4 Sharing - ₹7,500 per person
for (let number = 106; number <= 109; number++) {
    rooms.push({
        roomNumber: String(number),
        sharingType: 4,
        totalBeds: 4,
        monthlyRent: 7500
    });
}

// 6 rooms - 6 Sharing - ₹7,000 per person
for (let number = 110; number <= 115; number++) {
    rooms.push({
        roomNumber: String(number),
        sharingType: 6,
        totalBeds: 6,
        monthlyRent: 7000
    });
}

async function seedRooms() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error("MONGODB_URI is missing from .env");
        }

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("Connected to MongoDB.");

        let created = 0;
        let updated = 0;

        for (const roomData of rooms) {

            let room = await Room.findOne({
                roomNumber: roomData.roomNumber
            });

            if (!room) {

                room = new Room({
                    ...roomData,
                    occupiedBeds: 0
                });

                created++;

            } else {

                // Update room configuration but preserve occupants
                room.sharingType = roomData.sharingType;
                room.totalBeds = roomData.totalBeds;
                room.monthlyRent = roomData.monthlyRent;

                // Do not allow fewer beds than existing occupants
                if (room.occupiedBeds > roomData.totalBeds) {
                    throw new Error(
                        `Room ${roomData.roomNumber} has more occupants than its new capacity.`
                    );
                }

                updated++;
            }

            await room.save();
        }

        console.log("Room seeding completed.");
        console.log(`New rooms created: ${created}`);
        console.log(`Existing rooms updated: ${updated}`);
        console.log(`Total configured rooms: ${rooms.length}`);

    } catch (error) {

        console.error("Room seeding failed:", error.message);

        process.exitCode = 1;

    } finally {

        await mongoose.disconnect();
    }
}

seedRooms();
