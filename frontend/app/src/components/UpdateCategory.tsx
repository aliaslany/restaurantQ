import { useState, useEffect } from "react";
import {
  Button,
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
} from "@chakra-ui/react";
import { toast } from "react-toastify";
import { UpdateCategoryById } from "../hooks/api_v2/fetchCategory";
import "../UpdateCategory.css"; // Custom CSS file for styling

const UpdateCategory = ({ isOpen, onClose, category, refreshCategories }) => {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (category) {
      setName(category.name);
      setDescription(category.description);
    }
  }, [category]);

  const handleUpdateCategory = async () => {
    setIsSubmitting(true);
    try {
      const response = await UpdateCategoryById(category.id, {
        name,
        description,
      });
      toast.success(response, {
        position: "top-right",
        autoClose: 5000,
      });
      refreshCategories(); // Refresh the category list
      onClose(); // Close the modal
    } catch (error) {
      toast.error(error.response?.data?.msg || "خطا در به روز رسانی دسته بندی", {
        position: "top-right",
        autoClose: 5000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      setName("");
      setDescription("");
    }
  }, [isOpen]);

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} size="lg">
        <ModalOverlay />
        <ModalContent className="modal-container">
          <ModalHeader className="modal-header">به روز رسانی دسته بندی</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <FormControl>
              <FormLabel htmlFor="categoryName" className="form-label">دسته بندی</FormLabel>
              <Input
                id="categoryName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم دسته بندی"
                className="input-field"
              />
            </FormControl>

            <FormControl mt={4}>
              <FormLabel htmlFor="categoryDescription" className="form-label">تفصیلات</FormLabel>
              <Input
                id="categoryDescription"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تفصیلات"
                className="input-field"
              />
            </FormControl>
          </ModalBody>

          <ModalFooter>
            <Button
              colorScheme="blue"
              mr={3}
              onClick={handleUpdateCategory}
              isLoading={isSubmitting}
              className="btn-submit"
            >
              ثبت
            </Button>
            <Button onClick={onClose} className="btn-cancel">
              لغو
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </>
  );
};

export default UpdateCategory;
