const router = require('express').Router();
const { verifyQrToken } = require('../../middlewares/qr.middleware');
const { showScanner, verifyQr } = require('../../controllers/manager/managerScanner.controller');

router.get('/scanner', showScanner);
router.post('/qr/verify', verifyQrToken, verifyQr);

module.exports = router;
