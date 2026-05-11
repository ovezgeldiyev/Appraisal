document.addEventListener("DOMContentLoaded", function () {
  // Elements
  const cameraModal = document.querySelector(".camera-modal");
  const closeModal = document.querySelector(".close-modal");
  const cameraPreview = document.getElementById("camera-preview");
  const takePhotoBtn = document.getElementById("take-photo");
  const photoCanvas = document.getElementById("photo-canvas");
  const photoPreview = document.getElementById("photo-preview");
  const photoPreviewContainer = document.getElementById("photo-preview-container");
  const retakePhotoBtn = document.getElementById("retake-photo");
  const usePhotoBtn = document.getElementById("use-photo");
  const captureButtons = document.querySelectorAll(".capture-btn");
  const takePhotosBtn = document.getElementById("takePhotosBtn").parentNode;
  const startRecordingBtn = document.getElementById("start-recording");
  const stopRecordingBtn = document.getElementById("stop-recording");

  // Variables
  let currentStream = null;
  let currentPartItem = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let isRecording = false;

  // Event listeners for all capture buttons
  captureButtons.forEach((button) => {
    button.addEventListener("click", function () {
      currentPartItem = this.closest(".part-item");
      openCameraModal();
    });
  });

  // Take Photos button
  takePhotosBtn.addEventListener("click", function (e) {
    e.preventDefault();
    openCameraModal();

    // Add a one-time listener to close the modal after photo/video is used
    usePhotoBtn.addEventListener("click", closeCameraModal, { once: true });
  });
  closeModal.addEventListener("click", closeCameraModal);

  function openCameraModal() {
    cameraModal.style.display = "flex";
    startCamera();

    // Hide Retake and Use buttons when modal opens
    retakePhotoBtn.style.display = "none";
    usePhotoBtn.style.display = "none";

    if (currentPartItem?.dataset.part === "video") {
      takePhotoBtn.style.display = "none";
      startRecordingBtn.style.display = "inline-block";
      stopRecordingBtn.style.display = "none";
    } else {
      takePhotoBtn.style.display = "inline-block";
      startRecordingBtn.style.display = "none";
      stopRecordingBtn.style.display = "none";
    }
  }

  function closeCameraModal() {
    cameraModal.style.display = "none";
    stopCamera();
    resetCameraUI();
  }

  function startCamera() {
    if (currentStream) return;

    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: "environment",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: true,
      })
      .then(function (stream) {
        currentStream = stream;
        cameraPreview.srcObject = stream;
        cameraPreview.play();
      })
      .catch(function (err) {
        console.error("Error accessing camera: ", err);
        alert(
          "Could not access the camera. Please ensure you've granted camera permissions."
        );
      });
  }

  function stopCamera() {
    if (currentStream) {
      currentStream.getTracks().forEach((track) => track.stop());
      currentStream = null;
    }
  }

  takePhotoBtn.addEventListener("click", function () {
    if (!currentStream) return;

    const video = cameraPreview;
    photoCanvas.width = video.videoWidth;
    photoCanvas.height = video.videoHeight;

    const context = photoCanvas.getContext("2d");
    context.drawImage(video, 0, 0, photoCanvas.width, photoCanvas.height);

    const photoDataUrl = photoCanvas.toDataURL("image/jpeg", 0.8);
    photoPreview.src = photoDataUrl;

    cameraPreview.style.display = "none";
    takePhotoBtn.style.display = "none";
    photoPreviewContainer.style.display = "block";
    photoPreview.style.display = "block";
    photoPreviewContainer.innerHTML = "";
    photoPreviewContainer.appendChild(photoPreview);

    // Show Retake and Use buttons after taking photo
    retakePhotoBtn.style.display = "inline-block";
    usePhotoBtn.style.display = "inline-block";
  });

  startRecordingBtn.addEventListener("click", function () {
    if (!currentStream) return;
    recordedChunks = [];

    mediaRecorder = new MediaRecorder(currentStream, {
      mimeType: "video/webm",
    });

    mediaRecorder.ondataavailable = function (e) {
      if (e.data.size > 0) recordedChunks.push(e.data);
    };

    mediaRecorder.onstop = function () {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const videoURL = URL.createObjectURL(blob);

      const previewVideo = document.createElement("video");
      previewVideo.src = videoURL;
      previewVideo.controls = true;
      previewVideo.style.maxWidth = "100%";

      photoPreviewContainer.innerHTML = "";
      photoPreviewContainer.appendChild(previewVideo);

      cameraPreview.style.display = "none";
      startRecordingBtn.style.display = "none";
      stopRecordingBtn.style.display = "none";
      photoPreviewContainer.style.display = "block";

      // Show Retake and Use buttons after stopping recording
      retakePhotoBtn.style.display = "inline-block";
      usePhotoBtn.style.display = "inline-block";
    };

    mediaRecorder.start();
    isRecording = true;
    startRecordingBtn.style.display = "none";
    stopRecordingBtn.style.display = "inline-block";
  });

  stopRecordingBtn.addEventListener("click", function () {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      isRecording = false;
    }
  });

  retakePhotoBtn.addEventListener("click", function () {
    photoPreviewContainer.style.display = "none";
    cameraPreview.style.display = "block";

    if (currentPartItem?.dataset.part === "video") {
      startRecordingBtn.style.display = "inline-block";
      stopRecordingBtn.style.display = "none";
    } else {
      takePhotoBtn.style.display = "inline-block";
    }

    // Hide Retake and Use buttons again after retaking
    retakePhotoBtn.style.display = "none";
    usePhotoBtn.style.display = "none";
  });

  usePhotoBtn.addEventListener("click", function () {
    if (!currentPartItem) return;

    const partImageContainer = currentPartItem.querySelector(
      ".part-image-container"
    );
    const placeholder = currentPartItem.querySelector(".part-placeholder");
    const customImage = currentPartItem.querySelector(".part-custom-image");

    if (currentPartItem.dataset.part === "video") {
      const previewVideo = photoPreviewContainer.querySelector("video");
      if (previewVideo) {
        customImage.src = previewVideo.src;
        customImage.controls = true;
        customImage.style.display = "block";
      }
    } else {
      customImage.src = photoPreview.src;
      customImage.style.display = "block";
    }

    placeholder.style.opacity = "0.3";
    updateSectionCounter(currentPartItem.closest(".infoContent"));
    closeCameraModal();
  });

  function updateSectionCounter(section) {
    if (!section) return;

    const titleElement = section.querySelector(".infoContent__title h3");
    if (!titleElement) return;

    const titleText = titleElement.textContent;
    const matches = titleText.match(/(\d+)\/(\d+)/);
    if (!matches) return;

    const total = parseInt(matches[2]);
    const partItems = section.querySelectorAll(".part-item");
    let completedCount = 0;

    partItems.forEach((item) => {
      const customImage = item.querySelector(".part-custom-image");
      if (
        customImage &&
        customImage.style.display !== "none" &&
        customImage.src
      ) {
        completedCount++;
      }
    });

    const newTitle = titleText.replace(
      /(\d+)\/(\d+)/,
      `${completedCount}/${total}`
    );
    titleElement.textContent = newTitle;
  }

  function resetCameraUI() {
    cameraPreview.style.display = "block";
    takePhotoBtn.style.display = "none";
    startRecordingBtn.style.display = "none";
    stopRecordingBtn.style.display = "none";
    photoPreviewContainer.style.display = "none";
    photoPreview.style.display = "none";
    photoPreviewContainer.innerHTML = "";
    currentPartItem = null;

    // Hide Retake and Use buttons on reset
    retakePhotoBtn.style.display = "none";
    usePhotoBtn.style.display = "none";
  }

  cameraModal.addEventListener("click", function (e) {
    if (e.target === cameraModal) {
      closeCameraModal();
    }
  });

  window.addEventListener("beforeunload", function () {
    stopCamera();
  });

  function initializeCounters() {
    document.querySelectorAll(".infoContent").forEach((section) => {
      updateSectionCounter(section);
    });
  }

  initializeCounters();
});
