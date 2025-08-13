// src/MAIN_HOME/hompage/CertificateList.jsx
import React, { useEffect, useState } from "react";
import api from "../../axiosInstance";
import Card from "./ui/Card";
import Button from "./ui/Button";
import { toast } from "react-toastify";

const CertificateList = () => {
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api.get("/certificates/");
        if (!alive) return;
        setCertificates(res.data || []);
      } catch (e) {
        console.error(e);
        setErr("Failed to load certificates");
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  const handleDownload = (cert) => {
    // Placeholder action
    toast.info(`Downloading certificate for ${cert.course_title}...`);
    // Later: Implement actual file download using cert.certificate_data.path or API
  };

  if (loading) return <div className="p-6">Loading certificates…</div>;
  if (err) return <div className="p-6 text-red-600">{err}</div>;

  return (
    <div className="min-h-screen bg-[#f5f6fa] p-4 sm:p-6 md:p-6 font-sans space-y-4">
      <h2 className="text-2xl sm:text-3xl font-semibold mb-6 text-[#1e2b7a]">
        Your Certificates
      </h2>
      {certificates.length === 0 && (
        <p className="text-gray-600">You have no certificates yet.</p>
      )}

      {certificates.map((cert) => (
        <Card key={cert.id} className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-semibold">{cert.course_title}</h3>
            <p className="text-gray-600 text-sm">
              Issued on {new Date(cert.issued_at).toLocaleDateString()}
            </p>
          </div>
          <Button onClick={() => handleDownload(cert)}>Download</Button>
        </Card>
      ))}
    </div>
  );
};

export default CertificateList;
