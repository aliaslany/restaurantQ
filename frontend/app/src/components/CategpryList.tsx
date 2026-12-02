import React, { useEffect, useState } from "react";
import {
  Table,
  Thead,
  Tbody,
  Tfoot,
  Tr,
  Td,
  Th,
  TableContainer,
  Button,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useDisclosure,
  ButtonGroup
} from "@chakra-ui/react";
import { toast } from "react-toastify";
import { Link } from "react-router-dom";
import apiClient from "../services/api-client";
import AddCategory from "./AddCategory";
import UpdateCategory from "./UpdateCategory";
import { getCategory, deleteCategoryById } from "../hooks/api_v2/fetchCategory";
import "../CategpryList.css"; // Custom CSS file for styling

const CategoryList = () => {
  const [categories, setCategories] = useState([]);
  const [categoryidToDelete, setCategoryidToDelete] =
    useState(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [currentCategory, setCurrentCategory] = useState(null);
  const {
    isOpen: isUpdateModalOpen,
    onOpen: onOpenUpdateModal,
    onClose: onCloseUpdateModal,
  } = useDisclosure();

  useEffect(() => {
    getCategories();
  }, []);

  const getCategories = async () => {
    try {
      // const res = await apiClient.get("/categories");
      // setCategories(res.data);
      const res = await getCategory();
      setCategories(res);
    } catch (error) {
      toast.error("Failed to fetch categories. Please try again later.", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "light",
      });
      console.error("Error fetching categories:", error);
    }
    const handleEditCategory = (category) => {
      setCurrentCategory(category);
      onOpenUpdateModal();
    };
  };

  const deleteCategory = async () => {
    try {
      const res = await deleteCategoryById(categoryidToDelete);
      toast.success(res, {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "light",
      });
      setCategories(
        categories.filter(
          (category) => category.id !== categoryidToDelete
        )
      );

      onClose(); // Close the confirmation dialog
    } catch (error) {
      console.error(error);
      toast.error("خطا در حذف کردن دسته بندی", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "light",
      });
    }
  };

  const askDeleteCategory = (categoryid) => {
    setCategoryidToDelete(categoryid);
    onOpen();
  };

  // Confirmation dialog cancel ref
  const cancelRef = React.useRef();
  const handleEditCategory = (category) => {
    setCurrentCategory(category); // Set the current category for editing
    onOpenUpdateModal(); // Open the modal for updating
  };

  return (
    <>
      <AddCategory refreshCategories={getCategories} />
      <TableContainer borderLeftWidth="2px" borderLeftColor="gray"
        padding={8}
        border="1px solid #444"
        borderRadius="8px"
        boxShadow="lg"
        bg="gray.800"
      >
        <Table variant="striped" colorScheme="blackAlpha" size="md">
          <Thead>
            <Tr>
              <Th color="gray.300">#</Th>
              <Th color="gray.300">دسته بندی</Th>
              <Th color="gray.300">تفصیلات</Th>
              <Th color="gray.300">عملیات</Th>
            </Tr>
          </Thead>
          <Tbody>
            {categories.map((category, index) => (
              <Tr key={category.id} _hover={{ bg: "gray.700" }}>
                <Td color="gray.200">{index + 1}</Td>
                <Td color="gray.200">{category.name}</Td>
                <Td color="gray.200">{category.description}</Td>
                <Td>
                  <ButtonGroup spacing="4">
                    <button
                      className="custom-button"
                      onClick={() => handleEditCategory(category)}
                    >
                      ویرایش
                    </button>
                    <button
                      className="btn-reject"
                      onClick={() => askDeleteCategory(category.id)}
                    >
                      حذف
                    </button>
                  </ButtonGroup>
                </Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>


      {currentCategory && (
        <UpdateCategory
          isOpen={isUpdateModalOpen}
          onClose={onCloseUpdateModal}
          category={currentCategory}
          refreshCategories={getCategories}
        />
      )}
      {/* Confirmation Dialog */}
      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              حذف دسته بندی
            </AlertDialogHeader>

            <AlertDialogBody>
              مطمئني؟ بعد از آن نمی توانید این عمل را لغو کنید
            </AlertDialogBody>
            <AlertDialogFooter className="alert-dialog-footer">
              <Button ref={cancelRef} onClick={onClose} className="btn-cancel">
                لغو
              </Button>
              <Button colorScheme="red" onClick={deleteCategory} ml={3} className="btn-delete">
                حذف
              </Button>
            </AlertDialogFooter>


          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
  );
};

export default CategoryList;
