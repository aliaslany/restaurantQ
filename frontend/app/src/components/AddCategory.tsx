import { useState } from "react";
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalCloseButton,
  ModalBody,
  ModalFooter,
  FormControl,
  FormLabel,
  Input,
  useDisclosure,
} from "@chakra-ui/react";
import { toast } from "react-toastify";
import { AddCategoryByData } from "../hooks/api_v2/fetchCategory";
import "../AddCategory.css"; // Import custom CSS

const AddCategory = ({ refreshCategories }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleAddCategory = async () => {
    if (!name.trim() || !description.trim()) {
      toast.error("لطفاً همه فیلدها را پر کنید", {
        position: "top-right",
        autoClose: 5000,
      });
      return;
    }

    setIsLoading(true);
    try {
      const res = await AddCategoryByData({ name, description });
      toast.success(res, { position: "top-right", autoClose: 5000 });
      refreshCategories();
      onClose();
    } catch (error) {
      toast.error(error.response?.data?.msg || "خطا در اضافه کردن دسته بندی جدید", {
        position: "top-right",
        autoClose: 5000,
      });
    } finally {
      setIsLoading(false);
      setName("");
      setDescription("");
    }
  };

  return (
    <>
      <button className="btn-add-category" onClick={onOpen}>
        اضافه کردن دسته بندی جدید
      </button>

      <Modal isOpen={isOpen} onClose={onClose}>
        <ModalOverlay />
        <ModalContent className="custom-modal">
          <ModalHeader>دسته بندی جدید</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl>
              <FormLabel>دسته بندی</FormLabel>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم دسته بندی"
                className="custom-input"
              />
            </FormControl>

            <FormControl mt={4}>
              <FormLabel>تفصیلات</FormLabel>
              <Input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تفصیلات"
                className="custom-input"
              />
            </FormControl>
          </ModalBody>

          <ModalFooter>
            <button className="btn-submit" onClick={handleAddCategory} disabled={isLoading}>
              {isLoading ? "در حال ارسال..." : "ثبت"}
            </button>
            <button className="btn-cancel" onClick={onClose}>
              لغو
            </button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default AddCategory;
