import React, { useEffect, useState } from "react";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Input from "./ui/Input";
import Button from "./ui/Button";
import { toast } from "react-toastify";

const UserProfile = () => {
  const [profileId, setProfileId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [profileData, setProfileData] = useState({
    full_name: "",
    interests: "",
    domain: "",
    email: "",
    username: "",
  });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get("/profile/me/");
        if (!alive) return;
        setProfileId(res.data.id);
        setProfileData({
          full_name: res.data.full_name || "",
          interests: res.data.interests || "",
          domain: res.data.domain || "",
          email: res.data.email || "",
          username: res.data.username || "",
        });
      } catch (e) {
        console.error(e);
        setErr("Failed to load profile");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!profileId) return;
    setSaving(true);
    try {
      await api.patch(`/profile/${profileId}/`, {
        full_name: profileData.full_name,
        interests: profileData.interests,
        domain: profileData.domain,
      });
      toast.success("Profile saved");
    } catch (e) {
      console.error(e);
      toast.error("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-6">Loading profile…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  return (
    <div className="flex flex-col space-y-4">
      <h1 className="text-3xl font-bold text-gray-800">Your Profile</h1>
      <p className="text-gray-600">Update your personal information below.</p>

      <Card>
        <h2 className="text-xl font-semibold mb-2">User Information</h2>
        <p className="text-sm text-gray-600 mb-4">
          <strong>Email:</strong> {profileData.email} &nbsp;|&nbsp; <strong>Username:</strong> {profileData.username}
        </p>

        <form onSubmit={saveProfile} className="space-y-3">
          <Input
            placeholder="Full Name"
            value={profileData.full_name}
            onChange={(e) => setProfileData({ ...profileData, full_name: e.target.value })}
          />
          <Input
            placeholder="Your Interests (e.g., programming, design)"
            value={profileData.interests}
            onChange={(e) => setProfileData({ ...profileData, interests: e.target.value })}
          />
          <Input
            placeholder="Your Domain (e.g., software development)"
            value={profileData.domain}
            onChange={(e) => setProfileData({ ...profileData, domain: e.target.value })}
          />
          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save Profile"}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default UserProfile;
