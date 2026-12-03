
// =====================================================
// STEMAZING PHOTOBOOTH
// Coder-managed frame templates.
// Visitors cannot upload their own templates.
// =====================================================

const FRAME_OPTIONS = {
    2: [
        {
            name: "Pink Dream",
            file: "assets/frames/2-photo-pink.png"
        },
        {
            name: "Candy Pop",
            file: "assets/frames/2-photo-candy.png"
        }
    ],
    4: [
        {
            name: "Pink Dream",
            file: "assets/frames/4-photo-pink.png"
        },
        {
            name: "Candy Pop",
            file: "assets/frames/4-photo-candy.png"
        }
    ]
};

const COUNTDOWN_SECONDS = 5;

let chosenLayout = 2;
let totalShots = 4;
let photosToChoose = 2;

let photos = [];
let selectedPhotos = [];
let selectedFrame = 0;

let stream = null;
let isCapturing = false;
let captureCancelled = false;

// =====================================================
// ELEMENTS
// =====================================================

const video = document.getElementById("video");
const countdownDisplay = document.getElementById("countdown");
const cameraMessage = document.getElementById("cameraMessage");

const captureButton = document.getElementById("captureButton");
const retakeButton = document.getElementById("retakeButton");
const toFrameButton = document.getElementById("toFrameButton");

const photoCounter = document.getElementById("photoCounter");
const progressText = document.getElementById("progressText");
const miniGrid = document.getElementById("miniGrid");

const selectionGrid = document.getElementById("selectionGrid");
const selectionCount = document.getElementById("selectionCount");
const selectionInstructions = document.getElementById("selectionInstructions");

const stripCanvas = document.getElementById("stripCanvas");
const stripCtx = stripCanvas.getContext("2d");

const resultCanvas = document.getElementById("resultCanvas");
const resultCtx = resultCanvas.getContext("2d");

// =====================================================
// PAGE NAVIGATION
// =====================================================

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");
    window.scrollTo({ top: 0, behavior: "smooth" });
}

document.getElementById("startButton").addEventListener("click", () => {
    showPage("layoutPage");
});

document.getElementById("brandHome").addEventListener("click", event => {
    event.preventDefault();
    goHome();
});

document.getElementById("navHome").addEventListener("click", event => {
    event.preventDefault();
    goHome();
});

function goHome() {
    cancelCapture();
    stopCamera();
    showPage("homePage");
}

document.getElementById("layoutBack").addEventListener("click", () => {
    showPage("homePage");
});

// =====================================================
// LAYOUT CHOICE
// 2-photo strip: 4 shots, choose 2
// 4-photo strip: 6 shots, choose 4
// =====================================================

document.querySelectorAll(".layout-card").forEach(card => {
    card.addEventListener("click", async () => {
        chosenLayout = Number(card.dataset.layout);

        if (chosenLayout === 2) {
            totalShots = 4;
            photosToChoose = 2;
        } else {
            totalShots = 6;
            photosToChoose = 4;
        }

        resetSession();
        showPage("cameraPage");
        await startCamera();
    });
});

// =====================================================
// CAMERA
// =====================================================

async function startCamera() {
    try {
        if (stream) {
            video.srcObject = stream;
            return;
        }

        stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: "user",
                width: { ideal: 1280 },
                height: { ideal: 960 }
            },
            audio: false
        });

        video.srcObject = stream;
        cameraMessage.textContent = "CAMERA READY?";
    } catch (error) {
        cameraMessage.textContent = "CAMERA ACCESS NEEDED";
        progressText.textContent =
            "Allow camera access in your browser settings.";
        console.error("Camera error:", error);
    }
}

function stopCamera() {
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }

    video.srcObject = null;
}

// =====================================================
// TAKE PHOTOS WITH 5-SECOND COUNTDOWN
// =====================================================

captureButton.addEventListener("click", capturePhotos);
retakeButton.addEventListener("click", resetSession);

async function capturePhotos() {
    if (isCapturing) return;

    if (!stream) {
        await startCamera();
    }

    if (!stream) return;

    if (video.readyState < 2) {
        progressText.textContent = "Waiting for camera...";

        await new Promise(resolve => {
            video.addEventListener("loadeddata", resolve, { once: true });
        });
    }

    captureCancelled = false;
    isCapturing = true;

    captureButton.disabled = true;
    retakeButton.disabled = false;

    photos = [];
    selectedPhotos = [];

    updatePhotoProgress();

    for (let shot = 0; shot < totalShots; shot++) {
        if (captureCancelled) break;

        cameraMessage.textContent = `SHOT ${shot + 1} OF ${totalShots}`;

        for (
            let seconds = COUNTDOWN_SECONDS;
            seconds > 0;
            seconds--
        ) {
            if (captureCancelled) break;

            countdownDisplay.textContent = seconds;
            await wait(1000);
        }

        if (captureCancelled) break;

        countdownDisplay.textContent = "♡";
        await wait(250);

        if (captureCancelled) break;

        takePhoto();
        updatePhotoProgress();

        countdownDisplay.textContent = "";
        await wait(700);
    }

    isCapturing = false;
    captureButton.disabled = false;

    if (captureCancelled) {
        cameraMessage.textContent = "CAMERA READY?";
        captureButton.textContent = "START PHOTOS";
        return;
    }

    cameraMessage.textContent = "ALL DONE!";
    countdownDisplay.textContent = "★";
    progressText.textContent = "Choose your favorite shots next!";

    captureButton.textContent = "TAKE AGAIN";

    setTimeout(() => {
        if (photos.length === totalShots) {
            renderPhotoChoices();
            showPage("selectPage");
        }
    }, 900);
}

function takePhoto() {
    const photoCanvas = document.createElement("canvas");

    photoCanvas.width = 800;
    photoCanvas.height = 600;

    const ctx = photoCanvas.getContext("2d");

    // Mirror the captured image to match the preview.
    ctx.translate(photoCanvas.width, 0);
    ctx.scale(-1, 1);

    ctx.drawImage(
        video,
        0,
        0,
        photoCanvas.width,
        photoCanvas.height
    );

    photos.push(photoCanvas.toDataURL("image/png"));
}

function updatePhotoProgress() {
    photoCounter.textContent = `SHOT ${photos.length} / ${totalShots}`;

    progressText.textContent =
        `${totalShots - photos.length} shots remaining`;

    miniGrid.innerHTML = "";

    for (let i = 0; i < totalShots; i++) {
        const box = document.createElement("div");
        box.className = "mini-photo";

        if (photos[i]) {
            const img = document.createElement("img");
            img.src = photos[i];
            img.alt = `Shot ${i + 1}`;
            box.appendChild(img);
        }

        miniGrid.appendChild(box);
    }
}

function cancelCapture() {
    captureCancelled = true;
}

function resetSession() {
    cancelCapture();

    photos = [];
    selectedPhotos = [];
    selectedFrame = 0;

    countdownDisplay.textContent = "";
    cameraMessage.textContent = "CAMERA READY?";

    captureButton.textContent = "START PHOTOS";
    captureButton.disabled = false;

    toFrameButton.disabled = true;

    updatePhotoProgress();
}

// =====================================================
// PHOTO SELECTION
// =====================================================

function renderPhotoChoices() {
    selectionGrid.innerHTML = "";
    selectedPhotos = [];

    selectionInstructions.textContent =
        `Choose ${photosToChoose} photos from your ${totalShots} shots.`;

    selectionCount.textContent =
        `0 / ${photosToChoose} selected`;

    toFrameButton.disabled = true;

    photos.forEach((photo, index) => {
        const card = document.createElement("button");
        card.className = "photo-choice";
        card.type = "button";

        const img = document.createElement("img");
        img.src = photo;
        img.alt = `Photo ${index + 1}`;

        const number = document.createElement("span");
        number.className = "photo-number";
        number.textContent = `PHOTO ${index + 1}`;

        const check = document.createElement("span");
        check.className = "check-mark";
        check.textContent = "✓";
        check.style.display = "none";

        card.appendChild(img);
        card.appendChild(check);
        card.appendChild(number);

        card.addEventListener("click", () => {
            togglePhotoSelection(index, card, check);
        });

        selectionGrid.appendChild(card);
    });
}

function togglePhotoSelection(index, card, check) {
    const alreadySelected = selectedPhotos.includes(index);

    if (alreadySelected) {
        selectedPhotos = selectedPhotos.filter(
            photoIndex => photoIndex !== index
        );

        card.classList.remove("selected");
        check.style.display = "none";
    } else {
        if (selectedPhotos.length >= photosToChoose) {
            selectionCount.textContent =
                `You can only choose ${photosToChoose} photos.`;
            return;
        }

        selectedPhotos.push(index);

        card.classList.add("selected");
        check.style.display = "grid";
    }

    selectionCount.textContent =
        `${selectedPhotos.length} / ${photosToChoose} selected`;

    toFrameButton.disabled =
        selectedPhotos.length !== photosToChoose;
}

document.getElementById("selectBack").addEventListener("click", () => {
    showPage("cameraPage");
});

toFrameButton.addEventListener("click", async () => {
    selectedPhotos.sort((a, b) => a - b);

    selectedFrame = 0;
    renderFrameOptions();

    await drawPhotostrip(stripCanvas, stripCtx);
    showPage("framePage");
});

// =====================================================
// FRAME OPTIONS
// =====================================================

function renderFrameOptions() {
    const frameList = document.getElementById("frameList");
    frameList.innerHTML = "";

    const frames = FRAME_OPTIONS[chosenLayout];

    frames.forEach((frame, index) => {
        const button = document.createElement("button");
        button.className = "frame-option";
        button.type = "button";

        if (index === selectedFrame) {
            button.classList.add("selected");
        }

        const thumb = document.createElement("div");
        thumb.className = "frame-thumb";

        const img = document.createElement("img");
        img.src = frame.file;
        img.alt = frame.name;

        img.onerror = () => {
            img.remove();
            thumb.textContent = "♡";
            thumb.style.fontSize = "40px";
        };

        thumb.appendChild(img);

        const name = document.createElement("div");
        name.className = "frame-name";
        name.textContent = frame.name;

        button.appendChild(thumb);
        button.appendChild(name);

        button.addEventListener("click", async () => {
            selectedFrame = index;

            document.querySelectorAll(".frame-option").forEach(option => {
                option.classList.remove("selected");
            });

            button.classList.add("selected");

            await drawPhotostrip(stripCanvas, stripCtx);
        });

        frameList.appendChild(button);
    });
}

document.getElementById("frameBack").addEventListener("click", () => {
    showPage("selectPage");
});

// =====================================================
// DRAW PHOTO STRIP
// =====================================================

async function drawPhotostrip(canvas, ctx) {
    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Pink base
    ctx.fillStyle = "#fff0f7";
    ctx.fillRect(0, 0, width, height);

    // Pixel checkerboard
    const square = 30;

    for (let y = 0; y < height; y += square) {
        for (let x = 0; x < width; x += square) {
            if ((x / square + y / square) % 2 === 0) {
                ctx.fillStyle = "#ffd2e7";
                ctx.fillRect(x, y, square, square);
            }
        }
    }

    // STEMAZING heading
    ctx.fillStyle = "#ed2387";
    ctx.textAlign = "center";
    ctx.font = "bold 38px monospace";
    ctx.fillText("STEMAZING", width / 2, 70);

    const photoCount = chosenLayout;

    const marginX = 35;
    const gapX = 20;
    const gapY = 20;
    const top = 110;
    const bottom = 130;

    let photoWidth;
    let photoHeight;

    if (photoCount === 2) {
        // Two vertically stacked photos.
        photoWidth = width - marginX * 2;
        photoHeight = (height - top - bottom - gapY) / 2;
    } else {
        // Four photos in a 2 x 2 grid.
        photoWidth = (width - marginX * 2 - gapX) / 2;
        photoHeight = (height - top - bottom - gapY) / 2;
    }

    for (let i = 0; i < photoCount; i++) {
        const photoIndex = selectedPhotos[i];
        const photoData = photos[photoIndex];

        let x;
        let y;

        if (photoCount === 2) {
            x = marginX;
            y = top + i * (photoHeight + gapY);
        } else {
            const col = i % 2;
            const row = Math.floor(i / 2);

            x = marginX + col * (photoWidth + gapX);
            y = top + row * (photoHeight + gapY);
        }

        // White photo border
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(
            x - 8,
            y - 8,
            photoWidth + 16,
            photoHeight + 16
        );

        if (photoData) {
            try {
                const image = await loadImage(photoData);
                drawImageCover(
                    ctx,
                    image,
                    x,
                    y,
                    photoWidth,
                    photoHeight
                );
            } catch (error) {
                console.error("Photo could not be loaded:", error);
            }
        }
    }

    // Bottom caption
    ctx.fillStyle = "#ed2387";
    ctx.font = "bold 25px monospace";
    ctx.textAlign = "center";
    ctx.fillText("PINK INNOVATORS", width / 2, height - 50);

    // Overlay the coder's selected transparent frame.
    const frame = FRAME_OPTIONS[chosenLayout][selectedFrame];

    if (frame) {
        try {
            const frameImage = await loadImage(frame.file);
            ctx.drawImage(frameImage, 0, 0, width, height);
        } catch (error) {
            console.warn("Frame PNG not found:", frame.file);
        }
    }
}

function drawImageCover(ctx, image, x, y, width, height) {
    const imageRatio = image.width / image.height;
    const boxRatio = width / height;

    let sourceX = 0;
    let sourceY = 0;
    let sourceWidth = image.width;
    let sourceHeight = image.height;

    if (imageRatio > boxRatio) {
        sourceWidth = image.height * boxRatio;
        sourceX = (image.width - sourceWidth) / 2;
    } else {
        sourceHeight = image.width / boxRatio;
        sourceY = (image.height - sourceHeight) / 2;
    }

    ctx.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        x,
        y,
        width,
        height
    );
}

function loadImage(src) {
    return new Promise((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve(image);
        image.onerror = () => reject(
            new Error("Could not load image: " + src)
        );

        image.src = src;
    });
}

// =====================================================
// FINISH AND DOWNLOAD
// =====================================================

document.getElementById("finishButton").addEventListener("click", async () => {
    await drawPhotostrip(resultCanvas, resultCtx);
    showPage("resultPage");
});

document.getElementById("downloadButton").addEventListener("click", async () => {
    await drawPhotostrip(resultCanvas, resultCtx);

    const link = document.createElement("a");
    link.download = "STEMAZING-photostrip.png";
    link.href = resultCanvas.toDataURL("image/png");
    link.click();
});

document.getElementById("newSessionButton").addEventListener("click", () => {
    resetSession();
    showPage("layoutPage");
});

// =====================================================
// HELPERS
// =====================================================

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
