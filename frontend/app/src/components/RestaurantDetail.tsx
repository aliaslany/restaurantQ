import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from 'react-router-dom'; // For reading URL parameters
import NeshanMap from "./NeshanMap";
import {

  Box, Flex,
  Container, VStack,
  SimpleGrid, FormLabel,
  Text, Button,
  Image, Modal,
  ModalOverlay, ModalContent,
  ModalHeader, ModalBody,
  ModalFooter, useDisclosure

} from "@chakra-ui/react";

import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { getOneRestaurant, didUserAnswer, GetCommentsByRestaurantId, AddNewComment } from "../hooks/api_v2/fetchCategory";
import Comment from "./comment"
import CreateComment from "./createComment";

// Registering ChartJS components
ChartJS.register(ArcElement, Tooltip, Legend);


const RestaurantPage = () => {
  const { id } = useParams(); // Get the restaurant id from the URL
  const [restaurant, setRestaurant] = useState<any>(null); // State to store restaurant details
  const [loading, setLoading] = useState<boolean>(true);
  const [isVisible, setIsVisible] = useState<boolean>(true);
  const [comments, setComments] = useState([]); // State for storing comments
  const { isOpen, onOpen, onClose } = useDisclosure(); // Chakra UI modal hooks
  const [newComment, setNewComment] = useState({
    fullname: "",
    comment: "",
    created_at: new Date().toLocaleString(),
  });
  const [error, setError] = useState<string>('');

  const navigate = useNavigate();
  const chartData = {
    labels: ['Delivery', 'Takeaway', 'Dine-In'], // The categories for the chart
    datasets: [
      {
        label: 'Service Type Distribution', // Label for the dataset
        data: [30, 50, 20], // Percentages or counts for each category
        backgroundColor: [
          'rgba(75, 192, 192, 0.6)', // Color for Delivery
          'rgba(255, 159, 64, 0.6)', // Color for Takeaway
          'rgba(153, 102, 255, 0.6)', // Color for Dine-In
        ],
        hoverOffset: 4, // Effect on hover
      }
    ]
  };
  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      tooltip: {
        mode: 'index',
        intersect: false,
      },
    },
  };
  function showingRoadHandler() {
    window.open(`https://neshan.org/maps/routing/car/destination/${restaurant.latitude},${restaurant.longitude}#c35.696-51.425-14z-0p`)
  }
  async function answeringExpectation() {
    const isAnswered = await didUserAnswer(id, true)
    if (!isAnswered.message) {
      navigate(`/addَAnswers/restsaurant-id/${id}/Expectation`)
    } else {
      alert('شما یکبار ارزیابی این رستوران را انجام داده اید')
    }
  }
  function handlingCharView(_isVisible) {
    setIsVisible(_isVisible)
  }
  async function answeringPerception() {
    const isAnswered = await didUserAnswer(id, false)
    if (!isAnswered.message) {
      navigate(`/addَAnswers/restsaurant-id/${id}/Perception`)
    } else {
      alert('شما یکبار ارزیابی این رستوران را انجام داده اید')
    }
  }

  const handleCommentChange = (field, value) => {
    setNewComment((prev) => ({ ...prev, [field]: value, restaurant_id: id  }));
  };

  const handleCommentSubmit =async () => {
    await AddNewComment(newComment)
    onClose(); // Close the modal
  };


  useEffect(() => {
    const fetchRestaurantDetails = async (id) => {
      try {
        const response = await getOneRestaurant(id);
        setRestaurant(response);
        setLoading(false);
      } catch (error) {
        setError('Error fetching restaurant details.');
        setLoading(false);
      }
    };
    const fetchComments = async (id) => {
      try {
        const response = await GetCommentsByRestaurantId(id);
        setComments(response);
        setLoading(false);
      } catch (error) {
        setError('Error fetching comments details.');
        setLoading(false);
      }
    }

    fetchComments(id);
    fetchRestaurantDetails(id);
  }, [id]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (error) {
    return <div>{error}</div>;
  }

  if (!restaurant) {
    return <div>No restaurant found.</div>;
  }
  const updateMapLocation = (lat, lng) => {
    const baseUrl = "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d6476.885723070829!2d";

    const pb = `${lng}!3d${lat}!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3f8e00d61b70d255%3A0x4fd1111197bd6288!2z2KfYs9iq2KfZhiDYqtmH2LHYp9mG2Iwg2KrZh9ix2KfZhtiMINmF2YbYt9mC2Ycg27bYjCDigKvYrtuM2KfYqNin2YYg2qnYp9ix2q_YsSDYtNmF2KfZhNuM4oCs4oCO2Iwg2KfbjNix2KfZhg!5e0!3m2!1sfa!2sus!4v1732879790161!5m2!1sfa!2sus`;
    // Return the full URL
    return baseUrl + pb;
  };
  return (
    <Container maxW="container.xl" centerContent>
     <Box
        p={5}
        shadow="md"
        background="linear-gradient(rgba(4, 12, 29, 0.75),rgba(2, 7, 44, 0.86), rgba(3, 0, 17, 0.85))"
        borderWidth="1px"
        flex="1"
        borderRadius="md"
        width="full"
        mt={5}
      >

        {/* Restaurant Details */}
        <Box p={5}>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={10}>
            <VStack spacing={4} align="flex-start">
              {/* Column 1 */}
              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">نام رستوران</FormLabel>
              <Text>{restaurant.name}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">دسته بندی</FormLabel>
              <Text>{restaurant.category_id}</Text>

              <FormLabel  fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">ساعت شروع خدمات</FormLabel>
              <Text>{restaurant.opening_time}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">ساعت پایان خدمات</FormLabel>
              <Text>{restaurant.closing_time}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">روزهای کاری</FormLabel>
              <Text>{restaurant.working_days}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">سفارش غیر حضوری</FormLabel>
              <Text>{restaurant.deliver ? "بله" : "خیر"}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">بیرون بر</FormLabel>
              <Text>{restaurant.takeaway ? "بله" : "خیر"}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">حضور در رستوران</FormLabel>
              <Text>{restaurant.serving ? "بله" : "خیر"}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">موقعیت</FormLabel>
              <Text>عرض جغرافیایی: {restaurant.latitude}</Text>
              <Text>طول جغرافیایی: {restaurant.longitude}</Text>
              <Box width="full" overflow="hidden">
                <NeshanMap lat={restaurant.latitude} long={restaurant.longitude} />
              </Box>
              <Button onClick={showingRoadHandler}
                variant="contained"
                color="primary" // Use the primary color defined in the theme
                style={{
                  marginBottom: '16px',
                  marginTop: '16px',
                  borderRadius: '8px',  // Rounded corners
                  padding: '10px 20px', // Adjust padding for a better look
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
                  width: '89%',
                  background: '#1684e6'
                }}> مسیر یابی</Button>
            </VStack>

            <VStack spacing={4} align="flex-start">
              {/* Column 2 */}
              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">شهر</FormLabel>
              <Text>{restaurant.city}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">منطقه</FormLabel>
              <Text>{restaurant.district}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">خیابان</FormLabel>
              <Text>{restaurant.street}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">کوچه</FormLabel>
              <Text>{restaurant.avenue}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">کد پستی</FormLabel>
              <Text>{restaurant.postal_code}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">شماره تماس</FormLabel>
              <Text>{restaurant.phone}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">فیسبوک</FormLabel>
              <Text>{restaurant.facebook}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">اینستاگرام</FormLabel>
              <Text>{restaurant.instagram}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">واتس اپ</FormLabel>
              <Text>{restaurant.whatsapp}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">آدرس ایمیل</FormLabel>
              <Text>{restaurant.email}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">وب سایت</FormLabel>
              <Text>{restaurant.web}</Text>

              <FormLabel fontSize={{ base: "md", md: "lg" }}  fontWeight="bold" color="teal.600">تعداد بازدید</FormLabel>
              <Text>{restaurant.views}</Text>

              <Button
                onClick={answeringExpectation}
                variant="contained"
                color="primary"
                style={{
                  marginBottom: '5px',
                  marginTop: '30px',
                  borderRadius: '8px',  // Rounded corners
                  padding: '0',         // Remove extra padding to maintain square dimensions
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
                  width: '89%',        // Set width to make it a square
                  height: '50px',       // Set height to match width
                  background: '#1684e6',
                  display: 'flex',
                  alignItems: 'center', // Center content vertically
                  justifyContent: 'center', // Center content horizontally
                  fontFamily: 'Arial, sans-serif', // Apply custom font
                }}
              >
                {/* Add an appraisal icon and the text */}
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px', // Add spacing between the icon and text
                  fontSize: '16px', // Adjust font size
                }}>
                  <span>انتظارت از این رستوران چیه؟</span>
                </span>
              </Button>
              <Button
                onClick={answeringPerception}
                variant="contained"
                color="primary"
                style={{
                  marginBottom: '5px',
                  marginTop: '30px',
                  borderRadius: '8px',  // Rounded corners
                  padding: '0',         // Remove extra padding to maintain square dimensions
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
                  width: '89%',        // Set width to make it a square
                  height: '50px',       // Set height to match width
                  background: '#1684e6',
                  display: 'flex',
                  alignItems: 'center', // Center content vertically
                  justifyContent: 'center', // Center content horizontally
                  fontFamily: 'Arial, sans-serif', // Apply custom font
                }}
              >
                {/* Add an appraisal icon and the text */}
                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '5px', // Add spacing between the icon and text
                  fontSize: '16px', // Adjust font size
                }}>
                  <span>این رستوران رو بعد از بازدید چجوری میبینی؟</span>
                </span>
              </Button>
            </VStack>
          </SimpleGrid>
        </Box>

        <Button
          onClick={() => handlingCharView(!isVisible)}
          variant="contained"
          color="primary"
          style={{
            marginBottom: '5px',
            marginTop: '30px',
            borderRadius: '8px',  // Rounded corners
            padding: '0',         // Remove extra padding to maintain square dimensions
            boxShadow: '0 4px 6px rgba(0, 0, 0, 0.3)', // Add a shadow for depth
            width: '50%',        // Set width to make it a square
            height: '50px',       // Set height to match width
            background: '#1684e6',
            display: 'flex',
            alignItems: 'center', // Center content vertically
            justifyContent: 'center', // Center content horizontally
            fontFamily: 'Arial, sans-serif', // Apply custom font
          }}
        >
          {/* Add an appraisal icon and the text */}
          <span style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px', // Add spacing between the icon and text
            fontSize: '16px', // Adjust font size
          }}>
            {isVisible ? <span>پنهان کردن نمودار</span> : <span>مشاهده نمودار</span>}
          </span>
        </Button>
        {/* Doughnut Chart Section */}
        {isVisible && <Box p={5} mt={10} shadow="md" borderWidth="1px" borderRadius="md" width="50%">
          <Text fontSize="2xl" mb={4}>تحلیل داده‌ها</Text>
          <Doughnut data={chartData} options={chartOptions} />
        </Box>}
        {/* Comments Section */}
        <Comment comments={comments} onAddComment={onOpen} />

        {/* Add Comment Field */}

        {/* Add Comment Modal */}
        <Modal isOpen={isOpen} onClose={onClose} size={{ base: "full", md: "md" }}>
        <ModalOverlay />
          <ModalContent>
            <ModalHeader>یک کامنت جدید</ModalHeader>
            <ModalBody>
              <CreateComment onCommentChange={handleCommentChange} />
            </ModalBody>
            <ModalFooter>
              <Button colorScheme="blue" mr={3} onClick={handleCommentSubmit}>
                ثبت
              </Button>
              <Button variant="ghost" onClick={onClose}>
                لغو
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </Box>
    </Container>
  );
};

export default RestaurantPage;
