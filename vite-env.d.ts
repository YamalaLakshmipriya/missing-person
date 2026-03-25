import { useState, useRef } from 'react';
import { Upload, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { detectFaceAndGetDescriptor } from '../lib/faceRecognition';

export default function ReportMissing() {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: 'Male',
    description: '',
    last_seen_location: '',
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imageFile) {
      setMessage({ type: 'error', text: 'Please upload an image' });
      return;
    }

    setLoading(true);
    setMessage(null);

    try {
      const fileName = `${Date.now()}_${imageFile.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('missing-persons')
        .upload(fileName, imageFile);

      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage
        .from('missing-persons')
        .getPublicUrl(fileName);

      const imageUrl = urlData.publicUrl;

      let faceDescriptor = null;
      if (imgRef.current) {
        const descriptor = await detectFaceAndGetDescriptor(imgRef.current);
        if (descriptor) {
          faceDescriptor = Array.from(descriptor);
        }
      }

      const { error: insertError } = await supabase.from('missing_persons').insert({
        name: formData.name,
        age: parseInt(formData.age),
        gender: formData.gender,
        description: formData.description,
        last_seen_location: formData.last_seen_location,
        image_url: imageUrl,
        face_descriptor: faceDescriptor,
      });

      if (insertError) throw insertError;

      setMessage({ type: 'success', text: 'Missing person reported successfully!' });
      setFormData({
        name: '',
        age: '',
        gender: 'Male',
        description: '',
        last_seen_location: '',
      });
      setImageFile(null);
      setImagePreview('');
    } catch (error) {
      setMessage({ type: 'error', text: `Error: ${(error as Error).message}` });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold mb-6 text-gray-800">Report Missing Person</h2>

      {message && (
        <div
          className={`mb-4 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
          }`}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white shadow-md rounded-lg p-6">
        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Full Name *</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleInputChange}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter full name"
          />
        </div>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-gray-700 font-semibold mb-2">Age *</label>
            <input
              type="number"
              name="age"
              value={formData.age}
              onChange={handleInputChange}
              required
              min="1"
              max="120"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Age"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-2">Gender *</label>
            <select
              name="gender"
              value={formData.gender}
              onChange={handleInputChange}
              required
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Last Seen Location *</label>
          <input
            type="text"
            name="last_seen_location"
            value={formData.last_seen_location}
            onChange={handleInputChange}
            required
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="City, landmark, or address"
          />
        </div>

        <div className="mb-4">
          <label className="block text-gray-700 font-semibold mb-2">Description</label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            rows={4}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Physical description, clothing, distinguishing features..."
          />
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 font-semibold mb-2">Upload Photo *</label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-500 transition">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
              id="image-upload"
              required
            />
            <label htmlFor="image-upload" className="cursor-pointer">
              {imagePreview ? (
                <div>
                  <img
                    ref={imgRef}
                    src={imagePreview}
                    alt="Preview"
                    className="max-w-full h-64 mx-auto object-contain mb-2"
                    crossOrigin="anonymous"
                  />
                  <p className="text-sm text-gray-600">Click to change image</p>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <Upload size={48} className="text-gray-400 mb-2" />
                  <p className="text-gray-600">Click to upload image</p>
                  <p className="text-sm text-gray-500 mt-1">PNG, JPG up to 10MB</p>
                </div>
              )}
            </label>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-400 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader className="animate-spin" size={20} />
              <span>Submitting...</span>
            </>
          ) : (
            <span>Submit Report</span>
          )}
        </button>
      </form>
    </div>
  );
}
