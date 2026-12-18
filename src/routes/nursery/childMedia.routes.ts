import { Router } from "express";
import { verifyNurseryStaff } from "../../middlewares/nursery/authNursery.middleware";
import {
    handleChildMediaUpload,
    handleChildMediaBatchUpload,
} from "../../middlewares/nursery/uploadChildMedia.middleware";
import {
    createAlbum,
    getAllAlbums,
    getAlbumsByChild,
    getAlbumsByClassroom,
    getAlbumById,
    updateAlbum,
    addItemsToAlbum,
    deleteAlbum,
    createChildMedia,
    getAllChildMedia,
    getMediaByChild,
    getMediaByClassroom,
    getChildMediaById,
    updateChildMedia,
    deleteChildMedia,
} from "../../controllers/nursery/childMedia.controller";

const router = Router();

router.use(verifyNurseryStaff);

// مسارات الألبومات (يجب أن تكون قبل /:id)
router.post("/albums", handleChildMediaBatchUpload, createAlbum);
router.get("/albums", getAllAlbums);
router.get("/albums/child/:childId", getAlbumsByChild);
router.get("/albums/classroom/:classroomId", getAlbumsByClassroom);
router.get("/albums/:albumId", getAlbumById);
router.put("/albums/:albumId", updateAlbum);
router.post("/albums/:albumId/items", handleChildMediaBatchUpload, addItemsToAlbum);
router.delete("/albums/:albumId", deleteAlbum);

// مسارات العنصر الفردي
router.post("/", handleChildMediaUpload, createChildMedia);
router.get("/", getAllChildMedia);
router.get("/child/:childId", getMediaByChild);
router.get("/classroom/:classroomId", getMediaByClassroom);
router.get("/:id", getChildMediaById);
router.put("/:id", handleChildMediaUpload, updateChildMedia);
router.delete("/:id", deleteChildMedia);

export default router;
