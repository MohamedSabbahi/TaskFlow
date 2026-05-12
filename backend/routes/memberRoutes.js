const router = require('express').Router();
const { protect } = require('../middlewares/auth');
const { addMember, removeMember, getMembers } = require('../controllers/memberController');

router.use(protect);
router.route('/:id/members').get(getMembers).post(addMember);
router.delete('/:id/members/:memberId', removeMember);

module.exports = router;
