"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useEffect, use } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useParams, useRouter } from "next/navigation";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebaseConfig";
import image from "next/image";

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();

  const [foodname, setFoodName] = useState("");
  const [meal, setMeal] = useState("");
  const [date, setDate] = useState("");
  const [image_File, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [old_image_file, setOldImageFile] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    const fetchFood = async () => {
      try {
        const foodDoc = await getDoc(doc(db, "foods", resolvedParams.id));
        if (foodDoc.exists()) {
          const foodData = foodDoc.data();
          setFoodName(foodData.foodname);
          setMeal(foodData.meal);
          setDate(foodData.fooddate_at);
          setImagePreview(foodData.food_image_url || null);
          setOldImageFile(foodData.food_image_url || null);
        } else {
          alert("ไม่พบข้อมูลอาหาร");
          router.push("/dashboard");
        }
      } catch (error) {
        console.error("Error fetching food:", error);
        alert("เกิดข้อผิดพลาดในการโหลดข้อมูลอาหาร");
        router.push("/dashboard");
      } finally {
        setIsLoading(false);
      }
    };

    if (resolvedParams.id) {
      fetchFood();
    }
  }, [resolvedParams.id, router]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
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
    setIsUpdating(true);

    try {
      //* upload new image to supabase storage if image is selected
      let image_url = imagePreview; // Keep existing image URL by default

      if (image_File) {
        // Delete old image from Supabase storage if it exists
        if (old_image_file) {
          try {
            // Extract filename from Supabase URL
            const urlParts = old_image_file.split("/food_bk/");
            if (urlParts.length > 1) {
              const filename = urlParts[1].split("?")[0]; // Remove query params if any
              const { error: deleteError } = await supabase.storage
                .from("food_bk")
                .remove([filename]);

              if (deleteError) {
                console.error("Error deleting old image:", deleteError);
                // Continue with upload even if old image deletion fails
              }
            }
          } catch (deleteError) {
            console.error("Error deleting old image:", deleteError);
            // Continue with upload even if old image deletion fails
          }
        }

        // Upload new image
        const new_image_file_name = `${Date.now()}-${image.name}`;
        const { error: uploadError } = await supabase.storage
          .from("food_bk")
          .upload(new_image_file_name, image_File);
        if (uploadError) {
          alert("พบปัญหาในการอัปโหลดรูปภาพ");
          console.log(uploadError.message);
          setIsUpdating(false);
          return;
        }

        // Get public URL for the new image
        const { data } = await supabase.storage
          .from("food_bk")
          .getPublicUrl(new_image_file_name);
        image_url = data.publicUrl;
      }

      //* update form data in firestore
      await updateDoc(doc(db, "foods", resolvedParams.id), {
        foodname: foodname,
        meal: meal,
        fooddate_at: date,
        food_image_url: image_url || null,
      });

      alert("อัปเดตข้อมูลอาหารสำเร็จ");
      // redirect to dashboard
      router.push("/dashboard");
    } catch (error) {
      console.error("Update food error:", error);
      alert("เกิดข้อผิดพลาดในการอัปเดตข้อมูลอาหาร");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-purple-300 via-pink-400 to-red-500 p-4">
      <div className="bg-white bg-opacity-80 backdrop-filter backdrop-blur-sm p-8 md:p-12 rounded-3xl shadow-2xl max-w-lg w-full">
        <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 text-center mb-8">
          แก้ไขอาหาร
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Food Name Input */}
          <div>
            <label
              className="block text-gray-700 font-semibold mb-2"
              htmlFor="name"
            >
              ชื่ออาหาร
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={foodname}
              onChange={(e) => setFoodName(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 transition duration-200 text-gray-700"
              placeholder="กรุณาป้อนชื่ออาหาร"
              required
            />
          </div>

          {/* Meal Selection */}
          <div>
            <label
              className="block text-gray-700 font-semibold mb-2"
              htmlFor="meal"
            >
              มื้ออาหาร
            </label>
            <select
              id="meal"
              name="meal"
              value={meal}
              onChange={(e) => setMeal(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 transition duration-200 text-gray-700"
              required
            >
              {[
                { value: "breakfast", label: "เช้า" },
                { value: "lunch", label: "กลางวัน" },
                { value: "dinner", label: "เย็น" },
                { value: "snack", label: "ขนม" },
              ].map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          {/* Date Selection */}
          <div>
            <label
              className="block text-gray-700 font-semibold mb-2"
              htmlFor="date"
            >
              วันที่
            </label>
            <input
              type="date"
              id="date"
              value={date || ""}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-300 focus:outline-none focus:ring-2 focus:ring-purple-500 transition duration-200 text-gray-700"
            />
          </div>

          {/* Image Upload and Preview */}
          <div className="flex flex-col items-center justify-center">
            {imagePreview ? (
              <div className="relative w-48 h-48 mb-4">
                <Image
                  fill
                  src={imagePreview}
                  alt="Image Preview"
                  className="rounded-full w-full h-full object-cover border-4 border-purple-500 shadow-lg"
                />
              </div>
            ) : (
              <div className="w-48 h-48 mb-4 bg-gray-200 rounded-full flex items-center justify-center border-4 border-gray-400 shadow-inner text-gray-500">
                ไม่มีรูปภาพ
              </div>
            )}
            <label
              htmlFor="image-upload"
              className="bg-purple-500 text-white font-bold py-2 px-6 rounded-full cursor-pointer hover:bg-purple-600 transition duration-300 ease-in-out transform hover:scale-105 flex items-center space-x-2 shadow-md"
            >
              <span>อัปโหลดรูปภาพ</span>
            </label>
            <input
              id="image-upload"
              type="file"
              name="image"
              accept="image/*"
              onChange={handleImageChange}
              className="hidden"
            />
          </div>

          {/* Form Buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-4 sm:space-y-0 sm:space-x-4 pt-4">
            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="w-full sm:w-auto bg-gray-500 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-gray-600 transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center space-x-2"
            >
              <span>ย้อนกลับ</span>
            </button>
            <button
              type="submit"
              className="w-full sm:w-auto bg-blue-600 text-white font-bold py-3 px-8 rounded-full shadow-lg hover:bg-blue-700 transition duration-300 ease-in-out transform hover:scale-105 flex items-center justify-center space-x-2"
            >
              <span>บันทึก</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
