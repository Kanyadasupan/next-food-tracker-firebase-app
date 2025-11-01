"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebaseConfig";
import image from "next/image";

export default function Page() {
  const [foodname, setFoodName] = useState("");
  const [meal, setMeal] = useState("");
  const [date, setDate] = useState("");
  const [image_File, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

 function handleSelecImagePreview(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] || null;
    setImage(file);
    if (file) {
      // Validate file type
      if (!file.type.startsWith("image/")) {
        alert("Please select a valid image file");
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert("Image size should be less than 5MB");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.onerror = () => {
        alert("Error reading the file");
        setImagePreview(null);
      };
      reader.readAsDataURL(file);
    } else {
      setImagePreview(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      //* upload image to supabase storage
      let image_url = "";
      if (image_File) {
        // named new image file
        const new_image_file_name = `${Date.now()}-${image_File.name}`;
        // upload it
        const { data: uploadData, error } = await supabase.storage
          .from("food_bk")
          .upload(new_image_file_name, image_File);
        if (error) {
          alert("พบปัญหาในการอัปโหลดรูปภาพ");
          console.log(error.message);
          return;
        } else {
          const { data } = await supabase.storage
            .from("food_bk")
            .getPublicUrl(new_image_file_name);
          image_url = data.publicUrl;
        }
      }

      //* submit form data to firestore
      const docRef = await addDoc(collection(db, "foods"), {
        foodname: foodname,
        meal: meal,
        fooddate_at: date,
        food_image_url: image_url,
        created_at: serverTimestamp(),
        updated_at: serverTimestamp(),
      });

      alert("บันทึกข้อมูลอาหารสำเร็จ");
      // clear form
      setFoodName("");
      setMeal("");
      setDate("");
      setImage(null);
      setImagePreview(null);
      // redirect to dashboard
      router.push("/dashboard");
    } catch (error) {
      console.error("Save food error:", error);
      alert("เกิดข้อผิดพลาดในการบันทึกข้อมูลอาหาร");
    } finally {
      setIsLoading(false);
    }
  };
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-green-300 via-teal-400 to-cyan-500 p-4">
      <div className="bg-white bg-opacity-80 backdrop-filter backdrop-blur-sm p-8 md:p-12 rounded-3xl shadow-2xl max-w-lg w-full">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 text-center mb-8">
          เพิ่มอาหาร
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Food Name Input */}
          <div>
            <label className="block text-gray-700 font-semibold mb-2" htmlFor="name">
              ชื่ออาหาร
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={foodname}
              onChange={(e) => setFoodName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 transition duration-200 text-gray-300"
              placeholder="กรุณาป้อนชื่ออาหาร"
              required
            />
          </div>

          {/* Meal Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-2" htmlFor="meal">
              มื้ออาหาร
            </label>
            <select
              id="meal"
              name="meal"
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 transition duration-200 text-gray-300"
              required
            >
              <option value="" disabled>
              Select Meal
            </option>
            <option value="Breakfast">เมื้อเช้า</option>
            <option value="Lunch">มื้อกลางวัน</option>
            <option value="Dinner">มื้อเย็น</option>
            <option value="Snack">ขนม</option>
            </select>
          </div>

          {/* Date Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-2" htmlFor="date">
              วันที่
            </label>
            <input
              type="date"
              id="date"
              name="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-green-500 transition duration-200 text-gray-300"
              required
            />
          </div>

          {/* Image Upload and Preview */}
          <div className="mt-5 flex flex-col ">
            <label className="text-xl font-bold ">อับโหลดรูปภาพ</label>
            <input
              id="fileInput"
              type="file"
              className="hidden"
              accept="image/"
              onChange={handleSelecImagePreview}
            ></input>
            <label
              htmlFor="fileInput"
              className="mt-2 bg-gray-200 hover:bg-gray-300 transition-all duration-300 text-gray-700 font-bold py-2 px-4 w-max rounded cursor-pointer"
            >
              เลือกไฟล์
            </label>
            {imagePreview && (
              <div className="mt-4">
                <Image
                  src={imagePreview}
                  alt="Image Preview"
                  width={128}
                  height={128}
                  className="w-32 h-32 object-cover rounded-md border-4 border-purple-500 shadow-md"
                  unoptimized={true}
                />
              </div>
            )}
          </div>
        
          {/* Form Buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 sm:space-x-4 pt-4">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="w-full sm:w-auto bg-gray-500 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-gray-600 transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center space-x-2"
            >
              <span>ย้อนกลับ</span>
            </button>
            <button
              type="submit"

              className="w-full sm:w-auto bg-blue-600 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-blue-700 transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center space-x-2 "
            >
              <span>บันทึก</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
