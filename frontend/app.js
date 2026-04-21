const apiBaseUrl = "http://127.0.0.1:7071/api";

const ownerIdInput = document.getElementById("ownerId");
const eventNameInput = document.getElementById("eventName");
const createEventBtn = document.getElementById("createEventBtn");
const uploadBtn = document.getElementById("uploadBtn");
const mediaFileInput = document.getElementById("mediaFile");
const loadMediaBtn = document.getElementById("loadMediaBtn");
const mediaList = document.getElementById("mediaList");
const eventIdDisplay = document.getElementById("eventIdDisplay");
const statusMessage = document.getElementById("statusMessage");

let currentEventId = "";

function setStatus(message, isError = false) {
  statusMessage.textContent = message;
  statusMessage.style.color = isError ? "#dc2626" : "#111827";
}

createEventBtn.addEventListener("click", async () => {
  const ownerId = ownerIdInput.value.trim();
  const eventName = eventNameInput.value.trim();

  if (!ownerId || !eventName) {
    setStatus("Owner ID and Event Name are required.", true);
    return;
  }

  try {
    const response = await fetch(`${apiBaseUrl}/createEvent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ ownerId, eventName })
    });

    if (!response.ok) {
      throw new Error("Failed to create event.");
    }

    const data = await response.json();
    currentEventId = data.id;
    eventIdDisplay.textContent = currentEventId;
    setStatus(`Event created successfully: ${data.eventName}`);
  } catch (error) {
    setStatus(error.message, true);
  }
});

uploadBtn.addEventListener("click", async () => {
  const ownerId = ownerIdInput.value.trim();
  const file = mediaFileInput.files[0];

  if (!ownerId || !currentEventId || !file) {
    setStatus("Create an event and select a file before uploading.", true);
    return;
  }

  try {
    const base64Content = await toBase64(file);
    const pureBase64 = base64Content.split(",")[1];

    const response = await fetch(`${apiBaseUrl}/uploadMedia`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ownerId,
        eventId: currentEventId,
        fileName: file.name,
        fileContent: pureBase64
      })
    });

    if (!response.ok) {
      throw new Error("Failed to upload media.");
    }

    const data = await response.json();
    setStatus(`Uploaded successfully: ${data.fileName}`);
    loadMedia();
  } catch (error) {
    setStatus(error.message, true);
  }
});

loadMediaBtn.addEventListener("click", loadMedia);

async function loadMedia() {
  const ownerId = ownerIdInput.value.trim();

  if (!ownerId || !currentEventId) {
    setStatus("Create an event first before loading media.", true);
    return;
  }

  try {
    const response = await fetch(
      `${apiBaseUrl}/listMedia?ownerId=${encodeURIComponent(ownerId)}&eventId=${encodeURIComponent(currentEventId)}`
    );

    if (!response.ok) {
      throw new Error("Failed to load media list.");
    }

    const data = await response.json();
    mediaList.innerHTML = "";

    if (!Array.isArray(data) || data.length === 0) {
      mediaList.innerHTML = "<li>No media uploaded yet.</li>";
      setStatus("No media found for this event.");
      return;
    }

    data.forEach(item => {
      const li = document.createElement("li");
      li.innerHTML = `
        <span>${item.fileName}</span>
        <button class="delete-btn">Delete</button>
      `;

      li.querySelector(".delete-btn").addEventListener("click", async () => {
        await deleteMedia(item);
      });

      mediaList.appendChild(li);
    });

    setStatus("Media list loaded successfully.");
  } catch (error) {
    setStatus(error.message, true);
  }
}

async function deleteMedia(item) {
  try {
    const response = await fetch(`${apiBaseUrl}/deleteMedia`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        ownerId: item.ownerId,
        eventId: item.eventId,
        fileName: item.fileName,
        id: item.id
      })
    });

    if (!response.ok) {
      throw new Error("Failed to delete media.");
    }

    setStatus(`Deleted successfully: ${item.fileName}`);
    loadMedia();
  } catch (error) {
    setStatus(error.message, true);
  }
}

function toBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });
}