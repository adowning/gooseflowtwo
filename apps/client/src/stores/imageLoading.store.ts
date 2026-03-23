// Path: client/src/stores/imageLoading.store.ts
import { defineStore } from "pinia";
import { nextTick, ref } from "vue";

export const useImageLoadingStore = defineStore("imageLoading", () => {
  // State
  const areImagesLoading = ref(false);
  const imagesToLoad = ref(0);
  const imagesLoaded = ref(0);
  const initialScanPerformedOnView = ref(false); // NEW: Tracks if scan has run for the current view

  // Actions
  function resetImageLoadingState() {
    areImagesLoading.value = false;
    imagesToLoad.value = 0;
    imagesLoaded.value = 0;
    initialScanPerformedOnView.value = false; // CRITICAL: Reset this on route change
  }

  async function trackImagesInView() {
    await nextTick(); // Ensure DOM is updated before querying images

    const images = document.querySelectorAll("img");
    const pendingImages = Array.from(images).filter((img) => !img.complete);

    if (pendingImages.length === 0) {
      areImagesLoading.value = false;
      initialScanPerformedOnView.value = true; // Scan complete, no images loading or all are loaded
      return;
    }

    // If we reach here, pending images were found.
    areImagesLoading.value = true;
    imagesToLoad.value = pendingImages.length;
    imagesLoaded.value = 0;
    initialScanPerformedOnView.value = true; // Scan complete, images are now being tracked.

    pendingImages.forEach((img) => {
      const onImageLoadOrError = () => {
        imagesLoaded.value++;
        if (imagesLoaded.value >= imagesToLoad.value) {
          areImagesLoading.value = false;
          // initialScanPerformedOnView remains true; it's about the view's scan initiation.
        }
        // Clean up event listeners
        img.removeEventListener("load", onImageLoadOrError);
        img.removeEventListener("error", onImageLoadOrError);
      };
      img.addEventListener("load", onImageLoadOrError);
      img.addEventListener("error", onImageLoadOrError);
    });
  }

  return {
    areImagesLoading,
    imagesToLoad,
    imagesLoaded,
    initialScanPerformedOnView,
    resetImageLoadingState,
    trackImagesInView,
  };
});
