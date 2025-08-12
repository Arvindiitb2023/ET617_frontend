import React, { useState } from 'react';
import api from '../../axiosInstance';
import { toast} from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const ForgotPasswordModal = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [step, setStep] = useState(1);
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const sendOtp = async () => {
    if (!email) return toast.warn("Enter your email first");
    setSending(true);
    try {
      await api.post('/send-reset-otp/', { email });
      setOtpSent(true);
      toast.success("OTP sent to your email");
    } catch (err) {
      toast.error("Failed to send OTP");
    } finally {
      setSending(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp) return toast.warn("Enter the OTP sent to your email");
    setVerifying(true);
    try {
      await api.post('/verify-reset-otp/', { email, otp });
      toast.success("OTP verified");
      setStep(2);
    } catch (err) {
      toast.error("OTP verification failed");
    } finally {
      setVerifying(false);
    }
  };

  const resetPassword = async () => {
    if (newPassword !== confirmPassword) {
      return toast.error("Passwords do not match");
    }

    try {
      await api.post('/reset-password/', { email, otp, new_password: newPassword });
      toast.success("Password reset successful");
      onClose();
    } catch (err) {
      toast.error("Failed to reset password");
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
      
      <div className="w-full max-w-md bg-white rounded-md shadow-xl font-inter">
        <div className="bg-[#1f2a78] text-white p-4 flex items-center justify-between rounded-t-md relative">

          <h3 className="text-lg font-medium text-center w-full">Forgot Password</h3>
          <button className="text-white text-xl absolute right-4" onClick={onClose}>×</button>
        </div>

        <div className="p-6">
          {step === 1 && (
            <>
              <input
                type="email"
                placeholder="Enter Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={otpSent}
                className="w-full mb-3 px-4 py-2 border border-gray-300 rounded"
              />
              <input
                type="text"
                placeholder="Enter OTP"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="w-full mb-3 px-4 py-2 border border-gray-300 rounded"
              />
              {!otpSent ? (
                <button
                  className="w-full bg-[#1f2a78] text-white py-2 rounded-full hover:bg-[#0f1e5a] transition"
                  onClick={sendOtp}
                  disabled={sending}
                >
                  {sending ? "Sending..." : "Send OTP"}
                </button>
              ) : (
                <button
                  className="w-full bg-[#1f2a78] text-white py-2 rounded-full hover:bg-[#0f1e5a] transition"
                  onClick={verifyOtp}
                  disabled={verifying}
                >
                  {verifying ? "Verifying..." : "Verify OTP"}
                </button>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full mb-3 px-4 py-2 border border-gray-300 rounded"
              />
              <input
                type="password"
                placeholder="Confirm New Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full mb-3 px-4 py-2 border border-gray-300 rounded"
              />
              <button
                className="w-full bg-[#1f2a78] text-white py-2 rounded-full hover:bg-[#0f1e5a] transition"
                onClick={resetPassword}
              >
                Reset Password
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordModal;
