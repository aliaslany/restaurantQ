import '../AddRestaurant.css';
import {
  Button,
  useDisclosure
} from "@chakra-ui/react";
import RestaurantInputs from './RestaurantInputs'
const AddRestaurant = ({ }) => {
  const { isOpen, onOpen, onClose } = useDisclosure();
  return (
    <>
      <Button onClick={onOpen} className='btn-add-restaurant'>
        افزودن رستوران
      </Button>
      {isOpen && <RestaurantInputs isOpen={isOpen} onClose={onClose} />}
    </>
  );
};

export default AddRestaurant;
