import Feedback from '../models/Feedback.js';
import Hospital from '../models/Hospital.js';
import Notification from '../models/Notification.js';
import { io } from '../../server.js';

/**
 * Submit Feedback
 */
export const submitFeedback = async (req, res) => {
  try {
    const {
      hospitalId,
      appointmentId,
      doctorName,
      feedbackType,
      overallRating,
      ratings,
      title,
      description,
      wouldRecommend,
      positivePoints,
      improvementAreas,
      isAnonymous,
    } = req.body;

    // Validation
    if (!hospitalId || !overallRating || !title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Hospital ID, rating, title, and description are required',
      });
    }

    if (overallRating < 1 || overallRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating must be between 1 and 5',
      });
    }

    const feedback = new Feedback({
      patientId: req.userId,
      hospitalId,
      appointmentId,
      doctorName,
      feedbackType: feedbackType || 'Hospital',
      overallRating,
      ratings,
      title,
      description,
      wouldRecommend,
      positivePoints,
      improvementAreas,
      isAnonymous: isAnonymous || false,
    });

    await feedback.save();

    // Create notification for admin about new feedback
    try {
      const created = await Notification.create({
        patientId: req.userId,
        type: 'Other',
        title: 'Feedback Submitted',
        message: `New feedback submitted for hospital ${hospitalId}`,
        priority: 'Low',
        sentVia: ['InApp'],
        relatedEntity: { entityType: 'Feedback', entityId: feedback._id },
      });
      const notif = await Notification.findById(created._id).populate('patientId', 'firstName lastName email');
      io.to('admins').emit('admin-notification', notif);
    } catch (e) {
      console.error('Failed creating feedback notification:', e.message);
    }

    // Update hospital rating – include this submission when no approved reviews yet
    const approvedFeedback = await Feedback.find({ hospitalId, isApproved: true });
    let averageRating = 0;
    let totalReviews = approvedFeedback.length;

    if (totalReviews === 0) {
      // first rating, use the current one
      averageRating = overallRating;
      totalReviews = 1;
    } else {
      const sum = approvedFeedback.reduce((sum, fb) => sum + fb.overallRating, 0);
      averageRating = sum / totalReviews;
    }

    // round to two decimals
    averageRating = parseFloat(averageRating.toFixed(2));

    await Hospital.findByIdAndUpdate(hospitalId, {
      averageRating,
      totalReviews,
    });

    res.status(201).json({
      success: true,
      message: 'Feedback submitted successfully. It will be displayed after review.',
      feedback: {
        id: feedback._id,
        status: 'Pending Review',
      },
    });
  } catch (error) {
    console.error('Feedback error:', error);
    res.status(500).json({
      success: false,
      message: 'Error submitting feedback',
      error: error.message,
    });
  }
};

/**
 * Get Patient Feedback
 */
export const getPatientFeedback = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;

    const feedback = await Feedback.find({ patientId: req.userId })
      .populate('hospitalId', 'name address')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Feedback.countDocuments({ patientId: req.userId });

    res.status(200).json({
      success: true,
      data: feedback,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching feedback',
      error: error.message,
    });
  }
};

/**
 * Get Hospital Feedback
 */
export const getHospitalFeedback = async (req, res) => {
  try {
    const { hospitalId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const feedback = await Feedback.find({
      hospitalId,
      isApproved: true,
      isPublish: true,
    })
      .select('-patientId') // Don't show patient ID if anonymous is false (privacy)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await Feedback.countDocuments({
      hospitalId,
      isApproved: true,
      isPublish: true,
    });

    res.status(200).json({
      success: true,
      data: feedback,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching hospital feedback',
      error: error.message,
    });
  }
};

/**
 * Update Feedback
 */
export const updateFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const feedback = await Feedback.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!feedback || feedback.patientId.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to update this feedback',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Feedback updated successfully',
      feedback,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error updating feedback',
      error: error.message,
    });
  }
};

/**
 * Delete Feedback
 */
export const deleteFeedback = async (req, res) => {
  try {
    const { id } = req.params;

    const feedback = await Feedback.findById(id);

    if (!feedback || feedback.patientId.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized to delete this feedback',
      });
    }

    await Feedback.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: 'Feedback deleted successfully',
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error deleting feedback',
      error: error.message,
    });
  }
};
