
const API_URL = "/api/rooms";
const TENANT_API_URL = "/api/tenants";

const profession = document.getElementById("profession");
const referralSection = document.getElementById("referralSection");
const sharingType = document.getElementById("sharingType");
const roomNumber = document.getElementById("roomNumber");
const monthlyRent = document.getElementById("monthlyRent");
const roomMessage = document.getElementById("roomMessage");
const registrationForm = document.getElementById("registrationForm");
const formMessage = document.getElementById("formMessage");
const registerButton = document.getElementById("registerButton");

let availableRooms = [];

function formatCurrency(amount) {
    return "₹" + Number(amount || 0).toLocaleString("en-IN");
}

// Show referral field for students
profession.addEventListener("change", () => {
    if (profession.value === "Student") {
        referralSection.classList.remove("hidden");
    } else {
        referralSection.classList.add("hidden");
        document.getElementById("referralCode").value = "";
    }
});

// Reset room selection
function resetRoomSelection(message) {
    roomNumber.innerHTML = '<option value="">Select a room</option>';
    roomNumber.disabled = true;
    monthlyRent.textContent = "₹0";
    roomMessage.textContent = message;
}

// Load available rooms
async function loadRooms() {
    resetRoomSelection("Select sharing type first.");

    try {
        const response = await fetch(`${API_URL}/available`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load rooms.");
        }

        availableRooms = data.rooms || [];
        roomMessage.textContent = "Select your preferred sharing type.";

        if (sharingType.value) {
            displayRooms();
        }
    } catch (error) {
        console.error("Room loading error:", error);
        availableRooms = [];
        roomMessage.textContent = error.message;
        roomMessage.style.color = "red";
    }
}

// Display rooms according to sharing type
function displayRooms() {
    const selectedSharing = Number(sharingType.value);

    resetRoomSelection("Loading available rooms...");

    if (!selectedSharing) {
        resetRoomSelection("Select sharing type first.");
        return;
    }

    const filteredRooms = availableRooms.filter(room =>
        Number(room.sharingType) === selectedSharing &&
        Number(room.availableBeds) > 0
    );

    if (filteredRooms.length === 0) {
        resetRoomSelection("No rooms available for this sharing type.");
        return;
    }

    roomNumber.innerHTML =
        '<option value="">Select an available room</option>';

    filteredRooms.forEach(room => {
        const option = document.createElement("option");
        option.value = room._id;
        option.textContent =
            `${room.roomNumber} - ${room.availableBeds} beds available`;
        roomNumber.appendChild(option);
    });

    roomNumber.disabled = false;
    roomMessage.textContent =
        `${filteredRooms.length} available room(s) found.`;
    roomMessage.style.color = "";
}

sharingType.addEventListener("change", displayRooms);

// Display rent
roomNumber.addEventListener("change", () => {
    const selectedRoom = availableRooms.find(room =>
        room._id === roomNumber.value
    );

    if (!selectedRoom) {
        monthlyRent.textContent = "₹0";
        return;
    }

    monthlyRent.textContent = formatCurrency(selectedRoom.monthlyRent);
    roomMessage.textContent =
        `${selectedRoom.roomNumber} | ${selectedRoom.sharingType} Sharing`;
});

// Submit registration
registrationForm.addEventListener("submit", async event => {
    event.preventDefault();
    formMessage.textContent = "";

    if (!registrationForm.checkValidity()) {
        registrationForm.reportValidity();
        return;
    }

    const selectedRoom = availableRooms.find(room =>
        room._id === roomNumber.value
    );

    if (!selectedRoom) {
        formMessage.textContent = "Please select an available room.";
        formMessage.style.color = "red";
        return;
    }

    const registrationData = {
        name: document.getElementById("name").value.trim(),
        phone: document.getElementById("phone").value.trim(),
        email: document.getElementById("email").value.trim(),
        profession: profession.value,
        referralCode: profession.value === "Student"
            ? document.getElementById("referralCode").value.trim()
            : "",
        roomId: selectedRoom._id
    };

    try {
        registerButton.disabled = true;
        registerButton.textContent = "Submitting...";

        formMessage.style.color = "#2563eb";
        formMessage.textContent = "Saving your registration...";

        const response = await fetch(`${TENANT_API_URL}/register`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(registrationData)
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
            throw new Error(result.message || "Registration failed.");
        }

        // Redirect ONLY after the server confirms successful saving
        window.location.replace("/thankyou.html");

    } catch (error) {
        console.error("Registration error:", error);

        formMessage.style.color = "red";
        formMessage.textContent = error.message;

        await loadRooms();

        registerButton.disabled = false;
        registerButton.textContent = "Register";
    }
});

// Initialize
loadRooms();
