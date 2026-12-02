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
import RestaurantInputs from "./RestaurantInputs";
import AddRestaurant from "./AddRestaurant";
// import UpdateRestaurant from "./UpdateRestaurant";
import { deleteRestaurantById, getRestaurant, UpdateRestaurantById } from "../hooks/api_v2/fetchCategory";
import "../CategpryList.css"; // Custom CSS file for styling

const Restaurants = ({ User }) => {
  const [Restaurants, setRestaurants] = useState([]);
  const [restaurantIdToDelete, setRestaurantIdToDelete] =
    useState(null);
  const updateRestaurantDisClosure = useDisclosure();
  const deleteRestaurantDisClosure = useDisclosure();
  const [currentRestaurant, setCurrentRestaurant] = useState(null);


  useEffect(() => {
    getRestaurants();
  }, []);

  const getRestaurants = async () => {
    try {
      // const res = await apiClient.get("/Restaurants");
      // setRestaurants(res.data);
      const res = await getRestaurant();
      setRestaurants(res);
    } catch (error) {
      toast.error("Failed to fetch Restaurants. Please try again later.", {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "light",
      });
      console.error("Error fetching Restaurants:", error);
    }
  };

  const handlingVisibility = async (id, status) => {
    try {
      const response = await UpdateRestaurantById(id, { is_visible: status })
      alert(response.msg);
      await getRestaurants()
    } catch (error) {
      console.error("Error updating restaurant:", error);
      alert("An error occurred while updating restaurant.");
    }
  }

  const deleteRestaurant = async () => {
    try {
      let res = ''
      res = await deleteRestaurantById(restaurantIdToDelete);
      toast.success(res.msg, {
        position: "top-right",
        autoClose: 5000,
        closeOnClick: true,
        pauseOnHover: true,
        draggable: true,
        theme: "light",
      });
      setRestaurants(
        Restaurants.filter(
          (restaurant) => restaurant.id !== restaurantIdToDelete
        )
      );

      deleteRestaurantDisClosure.onClose(); // Close the confirmation dialog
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

  const askDeleteRestaurant = (restaurantId) => {
    setRestaurantIdToDelete(restaurantId);
    deleteRestaurantDisClosure.onOpen();
  };

  // Confirmation dialog cancel ref
  const cancelRef = React.useRef();
  const handleEditRestaurant = (restaurant) => {
    setCurrentRestaurant(restaurant); // Set the current restaurant for editing

  };

  return (
    <>
      <AddRestaurant />
      <TableContainer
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
              <Th color="gray.300">رستوران</Th>
              {User.isAdmin && <Th color="gray.300">نمایش/پنهان</Th>}
              <Th color="gray.300">عملیات</Th>
            </Tr>
          </Thead>
          <Tbody>
            {Restaurants.map((restaurant, index) => (
              <Tr key={restaurant.id} _hover={{ bg: "gray.700" }}>
                <Td color="gray.200">{index + 1}</Td>
                <Td color="gray.200">{restaurant.name}</Td>
                {User.isAdmin && <Td>
                  {!restaurant.is_visible && (
                    <button
                      className="btn-accept"
                      onClick={() => handlingVisibility(restaurant.id, true)}>
                      نمایش
                    </button>
                  ) || (
                      <button
                        className="btn-reject"
                        onClick={() => handlingVisibility(restaurant.id, false)}>
                        پنهان
                      </button>
                    )}
                </Td>}
                {((User.isAdmin || (User.id == restaurant.created_by)) && <Td>
                  <ButtonGroup spacing="4">
                    <button
                      className="custom-button"
                      onClick={() => {
                        handleEditRestaurant(restaurant)
                        updateRestaurantDisClosure.onOpen()
                      }}
                    >
                      ویرایش
                    </button>
                    <button
                      className="btn-reject"
                      onClick={() => askDeleteRestaurant(restaurant.id)}
                    >
                      حذف
                    </button>
                  </ButtonGroup>
                </Td>) || <p style={{marginRight:"30px"}}>این رستوران توسط شما ساخته نشده</p>}
              </Tr>
            ))}
          </Tbody>
        </Table>
      </TableContainer>


      {currentRestaurant && (
        <RestaurantInputs
          restaurant={currentRestaurant}
          isOpen={updateRestaurantDisClosure.isOpen}
          onClose={updateRestaurantDisClosure.onClose}
        />
      )}
      {/* Confirmation Dialog */}
      <AlertDialog
        isOpen={deleteRestaurantDisClosure.isOpen}
        leastDestructiveRef={cancelRef}
        onClose={deleteRestaurantDisClosure.onClose}
        isCentered
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              حذف رستوران
            </AlertDialogHeader>

            <AlertDialogBody>
              مطمئني؟ بعد از آن نمی توانید این عمل را لغو کنید
            </AlertDialogBody>
            <AlertDialogFooter className="alert-dialog-footer">
              <Button ref={cancelRef} onClick={deleteRestaurantDisClosure.onClose} className="btn-cancel">
                لغو
              </Button>
              <Button colorScheme="red" onClick={deleteRestaurant} ml={3} className="btn-delete">
                حذف
              </Button>
            </AlertDialogFooter>


          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
  );
};

export default Restaurants;
